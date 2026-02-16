from __future__ import annotations

from django.contrib.auth.models import User

from core_server.jee_mock_plugin.attempt_services import calculate_mockset_ranks
from core_server.jee_mock_plugin.models import StudentAttempt


def _get_student_best_attempts(student: User, include_adaptive: bool = True):
    attempts = StudentAttempt.objects.filter(student=student, is_submitted=True).select_related(
        "mockset"
    )
    if not include_adaptive:
        attempts = attempts.filter(mockset__is_adaptive=False)

    ordered = sorted(
        attempts,
        key=lambda attempt: (
            attempt.mockset_id,
            -attempt.total_score,
            attempt.submitted_at or attempt.started_at,
            attempt.id,
        ),
    )

    best_attempts = {}
    for attempt in ordered:
        if attempt.mockset_id not in best_attempts:
            best_attempts[attempt.mockset_id] = attempt

    return list(best_attempts.values())


def get_student_subject_profile(student: User, include_adaptive: bool = True):
    best_attempts = _get_student_best_attempts(student, include_adaptive=include_adaptive)

    subject_totals = {}
    subject_counts = {}
    for attempt in best_attempts:
        subject_breakdown = (
            attempt.snapshot_data.get("summary", {}).get("subject_breakdown", {})
        )
        for subject_code, subject_data in subject_breakdown.items():
            subject_totals[subject_code] = subject_totals.get(subject_code, 0.0) + float(
                subject_data.get("score", 0.0)
            )
            subject_counts[subject_code] = subject_counts.get(subject_code, 0) + 1

    subject_average_scores = {
        subject_code: (
            subject_totals[subject_code] / subject_counts[subject_code]
            if subject_counts[subject_code] > 0
            else 0.0
        )
        for subject_code in subject_totals
    }

    strongest_subject = None
    weakest_subject = None
    if subject_average_scores:
        strongest_subject = max(subject_average_scores.items(), key=lambda item: item[1])[0]
        weakest_subject = min(subject_average_scores.items(), key=lambda item: item[1])[0]

    return {
        "strongest_subject": strongest_subject,
        "weakest_subject": weakest_subject,
        "subject_average_scores": subject_average_scores,
    }


def classify_student_band(student: User):
    best_attempts = _get_student_best_attempts(student, include_adaptive=False)
    mocksets_by_id = {}
    for attempt in best_attempts:
        mocksets_by_id[attempt.mockset_id] = attempt.mockset

    percentiles = []
    for mockset in mocksets_by_id.values():
        ranked = calculate_mockset_ranks(mockset)
        student_row = next(
            (row for row in ranked if row["student_id"] == student.id),
            None,
        )
        if student_row is not None:
            percentiles.append(float(student_row.get("percentile", 0.0)))

    average_percentile = (sum(percentiles) / len(percentiles)) if percentiles else 0.0

    if average_percentile >= 80:
        band = "ADVANCED"
    elif average_percentile >= 50:
        band = "INTERMEDIATE"
    else:
        band = "FOUNDATION"

    return {
        "band": band,
        "average_percentile": round(average_percentile, 2),
    }
