from __future__ import annotations

from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from core_server.jee_mock_plugin.models import (
    MockSet,
    MockSetQuestion,
    StudentAnswer,
    StudentAttempt,
)


def _normalize_answer(value, question_type: str) -> str:
    if value is None:
        return ""

    normalized = str(value).strip()
    if question_type == "MCQ":
        return normalized.upper()
    return normalized


def get_duration_seconds(attempt: StudentAttempt) -> int:
    return attempt.mockset.duration_minutes * 60


def get_time_remaining_seconds(attempt: StudentAttempt, now=None) -> int:
    if attempt.is_submitted:
        return max(0, attempt.time_remaining_seconds)

    current_time = now or timezone.now()
    duration = get_duration_seconds(attempt)
    elapsed = int((current_time - attempt.started_at).total_seconds())
    return max(0, duration - elapsed)


def update_time_remaining(attempt: StudentAttempt, now=None) -> int:
    remaining = get_time_remaining_seconds(attempt, now=now)
    if not attempt.is_submitted and attempt.time_remaining_seconds != remaining:
        attempt.time_remaining_seconds = remaining
        attempt.save(update_fields=["time_remaining_seconds"])
    return remaining


def _attempt_question_links(attempt: StudentAttempt):
    return MockSetQuestion.objects.select_related("question__subject").filter(
        mockset=attempt.mockset
    ).order_by("order")


def _snapshot_summary(snapshot_data: dict):
    if not snapshot_data:
        return {}
    return snapshot_data.get("summary") or {}


def _snapshot_questions(snapshot_data: dict):
    if not snapshot_data:
        return []
    return snapshot_data.get("questions") or []


def serialize_attempt_questions(attempt: StudentAttempt):
    answers = {
        answer.question_id: answer.selected_answer
        for answer in attempt.answers.all()
    }

    return [
        {
            "question_id": link.question_id,
            "order": link.order,
            "subject": link.question.subject.code,
            "question_type": link.question.question_type,
            "question_text": link.question.question_text,
            "options": link.question.options,
            "marks": link.question.marks,
            "negative_marks": link.question.negative_marks,
            "selected_answer": answers.get(link.question_id),
        }
        for link in _attempt_question_links(attempt)
    ]


def build_submission_summary(attempt: StudentAttempt):
    if attempt.is_submitted and attempt.snapshot_data:
        summary = _snapshot_summary(attempt.snapshot_data)
        questions = _snapshot_questions(attempt.snapshot_data)
        return {
            "attempt_id": attempt.id,
            "attempt_number": attempt.attempt_number,
            "mockset_id": attempt.mockset_id,
            "mockset_name": attempt.mockset.name,
            "is_adaptive": attempt.mockset.is_adaptive,
            "total_score": summary.get("total_score", attempt.total_score),
            "total_questions": summary.get("total_questions", len(questions)),
            "max_score": summary.get("max_score", 0.0),
            "correct_count": summary.get("correct", 0),
            "incorrect_count": summary.get("incorrect", 0),
            "unanswered_count": summary.get("unanswered", 0),
            "subject_breakdown": summary.get("subject_breakdown", {}),
            "is_submitted": attempt.is_submitted,
            "submitted_at": attempt.submitted_at,
        }

    answers = {
        answer.question_id: answer
        for answer in attempt.answers.all()
    }

    total_questions = 0
    correct_count = 0
    incorrect_count = 0
    unanswered_count = 0
    max_score = 0.0

    for link in _attempt_question_links(attempt):
        total_questions += 1
        max_score += link.question.marks
        answer = answers.get(link.question_id)
        if not answer or not str(answer.selected_answer or "").strip():
            unanswered_count += 1
        elif answer.is_correct:
            correct_count += 1
        else:
            incorrect_count += 1

    return {
        "attempt_id": attempt.id,
        "attempt_number": attempt.attempt_number,
        "mockset_id": attempt.mockset_id,
        "mockset_name": attempt.mockset.name,
        "is_adaptive": attempt.mockset.is_adaptive,
        "total_score": attempt.total_score,
        "total_questions": total_questions,
        "max_score": max_score,
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "unanswered_count": unanswered_count,
        "subject_breakdown": {},
        "is_submitted": attempt.is_submitted,
        "submitted_at": attempt.submitted_at,
    }


@transaction.atomic
def submit_attempt(attempt: StudentAttempt):
    if attempt.is_submitted:
        return build_submission_summary(attempt)

    answers = {
        answer.question_id: answer
        for answer in attempt.answers.select_for_update()
    }

    total_score = 0.0
    total_questions = 0
    correct_count = 0
    incorrect_count = 0
    unanswered_count = 0
    max_score = 0.0
    snapshot_questions = []
    subject_breakdown = {}

    for link in _attempt_question_links(attempt):
        total_questions += 1
        question = link.question
        answer = answers.get(question.id)
        max_score += question.marks
        subject_code = question.subject.code

        subject_summary = subject_breakdown.setdefault(
            subject_code,
            {
                "score": 0.0,
                "correct": 0,
                "incorrect": 0,
                "unanswered": 0,
                "max_score": 0.0,
            },
        )
        subject_summary["max_score"] += question.marks

        selected_answer = None
        if answer:
            selected_answer = answer.selected_answer

        if not str(selected_answer or "").strip():
            unanswered_count += 1
            subject_summary["unanswered"] += 1
            if answer and (answer.is_correct or answer.marks_awarded != 0):
                answer.is_correct = False
                answer.marks_awarded = 0
                answer.save(update_fields=["is_correct", "marks_awarded"])

            snapshot_questions.append(
                {
                    "question_id": question.id,
                    "order": link.order,
                    "subject": question.subject.code,
                    "difficulty": question.difficulty,
                    "question_type": question.question_type,
                    "question_text": question.question_text,
                    "options": question.options,
                    "marks": question.marks,
                    "negative_marks": question.negative_marks,
                    "selected_answer": None,
                    "correct_answer": question.correct_answer,
                    "marks_awarded": 0,
                }
            )
            continue

        is_correct = _normalize_answer(selected_answer, question.question_type) == _normalize_answer(
            question.correct_answer,
            question.question_type,
        )

        marks_awarded = question.marks if is_correct else -question.negative_marks
        total_score += marks_awarded
        if is_correct:
            correct_count += 1
            subject_summary["correct"] += 1
        else:
            incorrect_count += 1
            subject_summary["incorrect"] += 1

        subject_summary["score"] += marks_awarded

        if answer:
            answer.is_correct = is_correct
            answer.marks_awarded = marks_awarded
            answer.save(update_fields=["is_correct", "marks_awarded"])
        else:
            StudentAnswer.objects.create(
                attempt=attempt,
                question=question,
                selected_answer=selected_answer,
                is_correct=is_correct,
                marks_awarded=marks_awarded,
            )

        snapshot_questions.append(
            {
                "question_id": question.id,
                "order": link.order,
                "subject": question.subject.code,
                "difficulty": question.difficulty,
                "question_type": question.question_type,
                "question_text": question.question_text,
                "options": question.options,
                "marks": question.marks,
                "negative_marks": question.negative_marks,
                "selected_answer": selected_answer,
                "correct_answer": question.correct_answer,
                "marks_awarded": marks_awarded,
            }
        )

    snapshot_data = {
        "questions": snapshot_questions,
        "summary": {
            "total_score": total_score,
            "total_questions": total_questions,
            "max_score": max_score,
            "correct": correct_count,
            "incorrect": incorrect_count,
            "unanswered": unanswered_count,
            "subject_breakdown": subject_breakdown,
        },
    }

    now = timezone.now()
    remaining = get_time_remaining_seconds(attempt, now=now)

    attempt.total_score = total_score
    attempt.is_submitted = True
    attempt.submitted_at = now
    attempt.time_remaining_seconds = remaining
    attempt.snapshot_data = snapshot_data
    attempt.save(
        update_fields=[
            "total_score",
            "is_submitted",
            "submitted_at",
            "time_remaining_seconds",
            "snapshot_data",
        ]
    )

    return build_submission_summary(attempt)


def submit_if_expired(attempt: StudentAttempt):
    remaining = update_time_remaining(attempt)
    if attempt.is_submitted:
        return build_submission_summary(attempt)

    if remaining <= 0:
        return submit_attempt(attempt)

    return None


def get_best_submitted_attempts(mockset: MockSet):
    attempts = list(
        StudentAttempt.objects.filter(mockset=mockset, is_submitted=True)
        .order_by("student_id", "-total_score", "submitted_at", "id")
    )

    best_attempts = []
    seen_students = set()
    for attempt in attempts:
        if attempt.student_id in seen_students:
            continue
        seen_students.add(attempt.student_id)
        best_attempts.append(attempt)
    return best_attempts


def _apply_percentiles(
    ranked_rows: list[dict],
    score_key: str,
    percentile_key: str = "percentile",
):
    total_students = len(ranked_rows)
    if total_students == 0:
        return ranked_rows

    score_counts = {}
    for row in ranked_rows:
        score = float(row[score_key])
        score_counts[score] = score_counts.get(score, 0) + 1

    sorted_scores = sorted(score_counts.keys(), reverse=True)
    higher_or_equal_so_far = 0
    score_to_percentile = {}

    for score in sorted_scores:
        same_score_count = score_counts[score]
        scores_below = total_students - (higher_or_equal_so_far + same_score_count)
        if total_students <= 1:
            percentile = 100.0
        else:
            percentile = (scores_below / (total_students - 1)) * 100
        score_to_percentile[score] = round(percentile, 2)
        higher_or_equal_so_far += same_score_count

    for row in ranked_rows:
        row[percentile_key] = score_to_percentile[float(row[score_key])]

    return ranked_rows


def calculate_mockset_ranks(mockset: MockSet):
    best_attempts = get_best_submitted_attempts(mockset)

    best_attempts.sort(
        key=lambda attempt: (
            -attempt.total_score,
            attempt.submitted_at or attempt.started_at,
            attempt.id,
        )
    )

    ranked = []
    previous_score = None
    current_rank = 0

    for position, attempt in enumerate(best_attempts, start=1):
        score = attempt.total_score
        if previous_score is None or score != previous_score:
            current_rank = position
            previous_score = score

        ranked.append(
            {
                "student_id": attempt.student_id,
                "best_attempt_id": attempt.id,
                "attempt_number": attempt.attempt_number,
                "best_score": score,
                "rank": current_rank,
            }
        )

    return _apply_percentiles(ranked, score_key="best_score", percentile_key="percentile")


def calculate_subject_ranks(mockset: MockSet, subject_code: str):
    normalized_subject = subject_code.upper()
    best_attempts = get_best_submitted_attempts(mockset)

    scored_attempts = []
    for attempt in best_attempts:
        subject_breakdown = _snapshot_summary(attempt.snapshot_data).get(
            "subject_breakdown",
            {},
        )
        subject_data = subject_breakdown.get(normalized_subject, {})
        subject_score = float(subject_data.get("score", 0.0))
        scored_attempts.append(
            {
                "student_id": attempt.student_id,
                "best_attempt_id": attempt.id,
                "attempt_number": attempt.attempt_number,
                "subject_score": subject_score,
                "submitted_at": attempt.submitted_at or attempt.started_at,
            }
        )

    scored_attempts.sort(
        key=lambda row: (
            -row["subject_score"],
            row["submitted_at"],
            row["best_attempt_id"],
        )
    )

    ranked = []
    previous_score = None
    current_rank = 0
    for position, row in enumerate(scored_attempts, start=1):
        if previous_score is None or row["subject_score"] != previous_score:
            current_rank = position
            previous_score = row["subject_score"]

        ranked.append(
            {
                "student_id": row["student_id"],
                "best_attempt_id": row["best_attempt_id"],
                "attempt_number": row["attempt_number"],
                "subject_score": row["subject_score"],
                "rank": current_rank,
            }
        )

    return _apply_percentiles(ranked, score_key="subject_score", percentile_key="percentile")


def attempt_expiry_time(attempt: StudentAttempt):
    return attempt.started_at + timedelta(seconds=get_duration_seconds(attempt))
