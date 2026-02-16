from __future__ import annotations

from math import floor

from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone

from core_server.jee_mock_plugin.models import MockSet, MockSetQuestion, Question, Subject
from core_server.jee_mock_plugin.performance_services import (
    classify_student_band,
    get_student_subject_profile,
)

ADAPTIVE_TOTAL_QUESTIONS = 30
ADAPTIVE_DURATION_MINUTES = 90

BAND_DIFFICULTY_WEIGHTS = {
    "ADVANCED": {Question.DIFFICULTY_HARD: 0.6, Question.DIFFICULTY_MEDIUM: 0.3, Question.DIFFICULTY_EASY: 0.1},
    "INTERMEDIATE": {Question.DIFFICULTY_MEDIUM: 0.5, Question.DIFFICULTY_HARD: 0.3, Question.DIFFICULTY_EASY: 0.2},
    "FOUNDATION": {Question.DIFFICULTY_EASY: 0.6, Question.DIFFICULTY_MEDIUM: 0.3, Question.DIFFICULTY_HARD: 0.1},
}


def _allocate_counts(total: int, weighted_items: list[tuple[str | int, float]]):
    if total <= 0:
        return {key: 0 for key, _ in weighted_items}

    normalized_total = sum(weight for _key, weight in weighted_items)
    if normalized_total <= 0:
        even_weight = 1 / len(weighted_items)
        weighted_items = [(key, even_weight) for key, _weight in weighted_items]
        normalized_total = 1

    raw_allocations = []
    allocated = 0
    for key, weight in weighted_items:
        normalized_weight = weight / normalized_total
        raw_value = total * normalized_weight
        count = floor(raw_value)
        raw_allocations.append((key, count, raw_value - count))
        allocated += count

    remaining = total - allocated
    raw_allocations.sort(key=lambda item: (-item[2], str(item[0])))

    index = 0
    while remaining > 0 and raw_allocations:
        key, count, remainder = raw_allocations[index]
        raw_allocations[index] = (key, count + 1, remainder)
        remaining -= 1
        index = (index + 1) % len(raw_allocations)

    return {key: count for key, count, _remainder in raw_allocations}


def _ordered_subjects_for_profile(profile: dict):
    subject_codes = list(Subject.objects.order_by("code").values_list("code", flat=True))
    average_scores = profile.get("subject_average_scores") or {}

    for subject_code in subject_codes:
        average_scores.setdefault(subject_code, 0.0)

    ordered = sorted(subject_codes, key=lambda subject_code: (average_scores.get(subject_code, 0.0), subject_code))
    if not ordered:
        ordered = ["PHY", "CHEM", "MATH"]

    weakest = ordered[0]
    strongest = ordered[-1]
    second_weakest = ordered[1] if len(ordered) > 1 else strongest

    return weakest, second_weakest, strongest


def _pick_questions(subject_difficulty_targets: dict[tuple[str, int], int], total_questions: int):
    selected = []
    selected_ids = set()

    def pick_from_queryset(queryset, limit):
        picked_count = 0
        if limit <= 0:
            return picked_count

        for question in queryset:
            if question.id in selected_ids:
                continue
            selected.append(question)
            selected_ids.add(question.id)
            picked_count += 1
            if picked_count >= limit:
                break
        return picked_count

    ordered_subjects = sorted({subject for subject, _difficulty in subject_difficulty_targets.keys()})
    ordered_difficulties = [
        Question.DIFFICULTY_HARD,
        Question.DIFFICULTY_MEDIUM,
        Question.DIFFICULTY_EASY,
    ]

    for subject_code in ordered_subjects:
        for difficulty in ordered_difficulties:
            target_count = subject_difficulty_targets.get((subject_code, difficulty), 0)
            if target_count <= 0:
                continue

            queryset = Question.objects.filter(
                subject__code=subject_code,
                difficulty=difficulty,
            ).order_by("id")
            picked = pick_from_queryset(queryset, target_count)

            shortage = target_count - picked
            if shortage > 0:
                same_subject_queryset = Question.objects.filter(subject__code=subject_code).order_by(
                    "difficulty",
                    "id",
                )
                picked_extra = pick_from_queryset(same_subject_queryset, shortage)
                shortage -= picked_extra

    if len(selected) < total_questions:
        any_queryset = Question.objects.order_by("subject__code", "difficulty", "id")
        pick_from_queryset(any_queryset, total_questions - len(selected))

    if len(selected) < total_questions:
        raise ValueError("Insufficient question pool to generate adaptive practice set.")

    return selected[:total_questions]


@transaction.atomic
def generate_adaptive_practice(student: User, total_questions: int = ADAPTIVE_TOTAL_QUESTIONS):
    band_info = classify_student_band(student)
    subject_profile = get_student_subject_profile(student, include_adaptive=True)

    weakest_subject, second_weakest_subject, strongest_subject = _ordered_subjects_for_profile(
        subject_profile
    )

    subject_weight_pairs = []
    for subject_code, weight in [
        (weakest_subject, 0.5),
        (second_weakest_subject, 0.3),
        (strongest_subject, 0.2),
    ]:
        subject_weight_pairs.append((subject_code, weight))

    merged_subject_weights = {}
    for subject_code, weight in subject_weight_pairs:
        merged_subject_weights[subject_code] = merged_subject_weights.get(subject_code, 0.0) + weight

    subject_distribution = _allocate_counts(
        total_questions,
        list(merged_subject_weights.items()),
    )

    band = band_info["band"]
    difficulty_weights = BAND_DIFFICULTY_WEIGHTS[band]
    difficulty_distribution = _allocate_counts(
        total_questions,
        [(difficulty, weight) for difficulty, weight in difficulty_weights.items()],
    )

    subject_difficulty_targets = {}
    for subject_code, subject_count in subject_distribution.items():
        per_subject = _allocate_counts(
            subject_count,
            [(difficulty, weight) for difficulty, weight in difficulty_weights.items()],
        )
        for difficulty, count in per_subject.items():
            subject_difficulty_targets[(subject_code, difficulty)] = count

    selected_questions = _pick_questions(subject_difficulty_targets, total_questions)
    total_marks = sum(question.marks for question in selected_questions)

    mockset = MockSet.objects.create(
        name=f"Adaptive Practice {student.username} {timezone.now().strftime('%Y%m%d%H%M%S')}",
        total_marks=total_marks,
        duration_minutes=ADAPTIVE_DURATION_MINUTES,
        max_attempts=1,
        is_published=False,
        is_adaptive=True,
        adaptive_owner=student,
    )

    mockset_question_rows = [
        MockSetQuestion(mockset=mockset, question=question, order=index)
        for index, question in enumerate(selected_questions, start=1)
    ]
    MockSetQuestion.objects.bulk_create(mockset_question_rows)

    final_subject_distribution = {}
    final_difficulty_distribution = {"1": 0, "2": 0, "3": 0}
    for question in selected_questions:
        final_subject_distribution[question.subject.code] = (
            final_subject_distribution.get(question.subject.code, 0) + 1
        )
        final_difficulty_distribution[str(question.difficulty)] += 1

    return {
        "generated_mock_id": mockset.id,
        "band": band,
        "average_percentile": band_info["average_percentile"],
        "breakdown": {
            "subject_distribution": final_subject_distribution,
            "difficulty_distribution": final_difficulty_distribution,
        },
    }
