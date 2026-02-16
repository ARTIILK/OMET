from collections import defaultdict

from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.generics import ListAPIView, ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core_server.jee_mock_plugin.adaptive_services import (
    ADAPTIVE_TOTAL_QUESTIONS,
    generate_adaptive_practice,
)
from core_server.jee_mock_plugin.attempt_services import (
    build_submission_summary,
    calculate_mockset_ranks,
    calculate_subject_ranks,
    get_best_submitted_attempts,
    serialize_attempt_questions,
    submit_attempt,
    submit_if_expired,
    update_time_remaining,
)
from core_server.jee_mock_plugin.models import (
    MockSet,
    MockSetQuestion,
    Question,
    StaffSubjectAssignment,
    StudentAnswer,
    StudentAttempt,
    Subject,
)
from core_server.jee_mock_plugin.performance_services import get_student_subject_profile
from core_server.jee_mock_plugin.permissions import (
    IsAdmin,
    IsStaffOfSubject,
    IsStudent,
    get_user_role,
)
from core_server.jee_mock_plugin.serializers import (
    MockSetSerializer,
    QuestionSerializer,
    SaveAnswerSerializer,
    StaffAssignmentSerializer,
)


def _get_staff_assignment(user):
    return StaffSubjectAssignment.objects.select_related("subject").filter(user=user).first()


def _assert_staff_mockset_access(user, mockset):
    assignment = _get_staff_assignment(user)
    if not assignment:
        raise PermissionDenied("Staff user must be assigned to a subject first.")

    has_subject_questions = mockset.mock_questions.filter(
        question__subject_id=assignment.subject_id
    ).exists()
    if not has_subject_questions:
        raise PermissionDenied("Staff can access only mocksets for their assigned subject.")

    return assignment


def _assert_student_mockset_access(user, mockset):
    if mockset.is_adaptive:
        if mockset.adaptive_owner_id != user.id:
            raise PermissionDenied("You are not allowed to access this adaptive mockset.")
        return

    if not mockset.is_published:
        raise PermissionDenied("Mockset is not published.")


class QuestionListCreateView(ListCreateAPIView):
    serializer_class = QuestionSerializer
    permission_classes = [IsAuthenticated]
    queryset = Question.objects.select_related("subject").all()

    def get_queryset(self):
        role = get_user_role(self.request.user)
        queryset = super().get_queryset()

        if role == "ADMIN":
            return queryset

        if role == "STAFF":
            assignment = _get_staff_assignment(self.request.user)
            if not assignment:
                return queryset.none()
            return queryset.filter(subject_id=assignment.subject_id)

        raise PermissionDenied("Students cannot access question endpoints.")

    def create(self, request, *args, **kwargs):
        role = get_user_role(request.user)

        if role == "STUDENT":
            raise PermissionDenied("Students cannot access question endpoints.")

        if role == "STAFF" and not _get_staff_assignment(request.user):
            raise PermissionDenied("Staff user must be assigned to a subject first.")

        return super().create(request, *args, **kwargs)


class QuestionDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = QuestionSerializer
    permission_classes = [IsAuthenticated]
    queryset = Question.objects.select_related("subject").all()

    def _get_staff_assignment(self):
        assignment = _get_staff_assignment(self.request.user)
        if not assignment:
            raise PermissionDenied("Staff user must be assigned to a subject first.")
        return assignment

    def get_object(self):
        obj = super().get_object()
        role = get_user_role(self.request.user)

        if role == "STUDENT":
            raise PermissionDenied("Students cannot access question endpoints.")

        if role == "STAFF":
            assignment = self._get_staff_assignment()
            if not IsStaffOfSubject().has_object_permission(self.request, self, obj):
                raise PermissionDenied(
                    "Staff can only access questions from their assigned subject."
                )
            if obj.subject_id != assignment.subject_id:
                raise PermissionDenied(
                    "Staff can only access questions from their assigned subject."
                )

        return obj

    def perform_update(self, serializer):
        role = get_user_role(self.request.user)

        if role == "STAFF":
            assignment = self._get_staff_assignment()
            serializer.save(subject=assignment.subject)
            return

        serializer.save()


class MockSetListView(ListAPIView):
    serializer_class = MockSetSerializer
    permission_classes = [IsAuthenticated]
    queryset = MockSet.objects.all()

    def get_queryset(self):
        role = get_user_role(self.request.user)
        queryset = super().get_queryset().filter(is_adaptive=False)

        if role in {"ADMIN", "STAFF"}:
            return queryset

        if role == "STUDENT":
            return queryset.filter(is_published=True)

        return queryset.none()


class AssignStaffView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):
        serializer = StaffAssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        assignment = serializer.save()
        output = StaffAssignmentSerializer(assignment)
        return Response(output.data, status=status.HTTP_201_CREATED)


class StartAttemptView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, mockset_id: int):
        mockset = MockSet.objects.filter(pk=mockset_id).first()
        if not mockset:
            raise NotFound("Mockset not found.")

        _assert_student_mockset_access(request.user, mockset)

        attempt = None
        active_attempt = (
            StudentAttempt.objects.select_related("mockset")
            .prefetch_related("answers")
            .filter(student=request.user, is_submitted=False)
            .first()
        )

        if active_attempt:
            submit_if_expired(active_attempt)
            active_attempt.refresh_from_db()
            if not active_attempt.is_submitted:
                if active_attempt.mockset_id != mockset.id:
                    return Response(
                        {
                            "detail": (
                                "Finish or submit your active attempt before starting another mockset."
                            ),
                            "active_attempt_id": active_attempt.id,
                            "active_mockset_id": active_attempt.mockset_id,
                        },
                        status=status.HTTP_409_CONFLICT,
                    )
                attempt = active_attempt

        if not attempt or attempt.is_submitted:
            existing_attempt_count = StudentAttempt.objects.filter(
                student=request.user,
                mockset=mockset,
            ).count()
            if (
                mockset.max_attempts is not None
                and existing_attempt_count >= mockset.max_attempts
            ):
                return Response(
                    {"detail": "Maximum attempt limit reached for this mockset."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            attempt = StudentAttempt.objects.create(
                student=request.user,
                mockset=mockset,
                time_remaining_seconds=mockset.duration_minutes * 60,
            )

        time_remaining = update_time_remaining(attempt)
        questions = serialize_attempt_questions(attempt)

        return Response(
            {
                "attempt_id": attempt.id,
                "attempt_number": attempt.attempt_number,
                "mockset_id": mockset.id,
                "mockset_name": mockset.name,
                "is_adaptive": mockset.is_adaptive,
                "duration": mockset.duration_minutes * 60,
                "max_attempts": mockset.max_attempts,
                "time_remaining_seconds": time_remaining,
                "started_at": attempt.started_at,
                "questions": questions,
            },
            status=status.HTTP_200_OK,
        )


class StudentAttemptAccessMixin:
    def get_attempt(self, request, attempt_id: int) -> StudentAttempt:
        attempt = (
            StudentAttempt.objects.select_related("mockset", "student")
            .prefetch_related("answers")
            .filter(pk=attempt_id, student=request.user)
            .first()
        )
        if not attempt:
            raise NotFound("Attempt not found.")
        if attempt.mockset.is_adaptive and attempt.mockset.adaptive_owner_id != request.user.id:
            raise NotFound("Attempt not found.")
        return attempt


class SaveAnswerView(StudentAttemptAccessMixin, APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, attempt_id: int):
        attempt = self.get_attempt(request, attempt_id)

        if attempt.is_submitted:
            return Response(
                {"detail": "Attempt already submitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        expired_summary = submit_if_expired(attempt)
        attempt.refresh_from_db()
        if attempt.is_submitted:
            return Response(
                {
                    "detail": "Attempt time expired and was submitted automatically.",
                    "auto_submitted": True,
                    "result": expired_summary or build_submission_summary(attempt),
                },
                status=status.HTTP_200_OK,
            )

        serializer = SaveAnswerSerializer(data=request.data, context={"attempt": attempt})
        serializer.is_valid(raise_exception=True)
        question = serializer.validated_data["question"]
        selected_answer = serializer.validated_data.get("selected_answer")

        answer, _ = StudentAnswer.objects.update_or_create(
            attempt=attempt,
            question=question,
            defaults={"selected_answer": selected_answer},
        )

        expired_summary = submit_if_expired(attempt)
        attempt.refresh_from_db()
        if attempt.is_submitted:
            return Response(
                {
                    "detail": "Attempt time expired and was submitted automatically.",
                    "auto_submitted": True,
                    "result": expired_summary or build_submission_summary(attempt),
                },
                status=status.HTTP_200_OK,
            )

        time_remaining = update_time_remaining(attempt)

        return Response(
            {
                "attempt_id": attempt.id,
                "attempt_number": attempt.attempt_number,
                "question_id": question.id,
                "selected_answer": answer.selected_answer,
                "saved": True,
                "time_remaining_seconds": time_remaining,
            },
            status=status.HTTP_200_OK,
        )


class SubmitAttemptView(StudentAttemptAccessMixin, APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request, attempt_id: int):
        attempt = self.get_attempt(request, attempt_id)

        if attempt.is_submitted:
            return Response(
                {
                    "detail": "Attempt already submitted.",
                    "result": build_submission_summary(attempt),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        summary = submit_if_expired(attempt)
        attempt.refresh_from_db()
        if attempt.is_submitted:
            return Response(
                summary or build_submission_summary(attempt),
                status=status.HTTP_200_OK,
            )

        summary = submit_attempt(attempt)
        return Response(summary, status=status.HTTP_200_OK)


class AttemptDetailView(StudentAttemptAccessMixin, APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, attempt_id: int):
        attempt = self.get_attempt(request, attempt_id)
        expired_summary = submit_if_expired(attempt)
        attempt.refresh_from_db()
        time_remaining = update_time_remaining(attempt)
        questions = (
            attempt.snapshot_data.get("questions", [])
            if attempt.is_submitted and attempt.snapshot_data
            else serialize_attempt_questions(attempt)
        )

        response_data = {
            "attempt_id": attempt.id,
            "attempt_number": attempt.attempt_number,
            "mockset_id": attempt.mockset_id,
            "mockset_name": attempt.mockset.name,
            "is_adaptive": attempt.mockset.is_adaptive,
            "duration_seconds": attempt.mockset.duration_minutes * 60,
            "started_at": attempt.started_at,
            "submitted_at": attempt.submitted_at,
            "is_submitted": attempt.is_submitted,
            "is_locked": attempt.is_submitted,
            "can_mutate": not attempt.is_submitted,
            "time_remaining_seconds": time_remaining,
            "questions": questions,
        }

        if attempt.is_submitted:
            response_data["result"] = expired_summary or build_submission_summary(attempt)

        return Response(response_data, status=status.HTTP_200_OK)


class AttemptReviewView(StudentAttemptAccessMixin, APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request, attempt_id: int):
        attempt = self.get_attempt(request, attempt_id)
        if not attempt.is_submitted:
            return Response(
                {"detail": "Attempt must be submitted before review."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not attempt.snapshot_data:
            return Response(
                {"detail": "Snapshot data is not available for this attempt."},
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            {
                "attempt_id": attempt.id,
                "attempt_number": attempt.attempt_number,
                "mockset_id": attempt.mockset_id,
                "mockset_name": attempt.mockset.name,
                "is_adaptive": attempt.mockset.is_adaptive,
                "submitted_at": attempt.submitted_at,
                "snapshot_data": attempt.snapshot_data,
            },
            status=status.HTTP_200_OK,
        )


class MockSetLeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, mockset_id: int):
        mockset = MockSet.objects.filter(pk=mockset_id).first()
        if not mockset:
            raise NotFound("Mockset not found.")
        if mockset.is_adaptive:
            raise NotFound("Leaderboard is not available for adaptive mocksets.")

        role = get_user_role(request.user)
        if role == "ADMIN":
            pass
        elif role == "STAFF":
            _assert_staff_mockset_access(request.user, mockset)
        elif role == "STUDENT":
            if not mockset.is_published:
                raise PermissionDenied("Students can view leaderboards only for published mocksets.")
        else:
            raise PermissionDenied("You are not allowed to access leaderboard data.")

        ranked_attempts = calculate_mockset_ranks(mockset)
        top_ranked_attempts = ranked_attempts[:100]

        response_data = {
            "mockset_id": mockset.id,
            "total_participants": len(ranked_attempts),
            "ranked": top_ranked_attempts,
        }

        if role == "STUDENT":
            student_entry = next(
                (entry for entry in ranked_attempts if entry["student_id"] == request.user.id),
                None,
            )
            in_top_100 = any(
                entry["student_id"] == request.user.id for entry in top_ranked_attempts
            )

            if student_entry and not in_top_100:
                response_data["student_rank"] = {
                    "rank": student_entry["rank"],
                    "best_score": student_entry["best_score"],
                    "best_attempt_id": student_entry["best_attempt_id"],
                    "attempt_number": student_entry["attempt_number"],
                    "percentile": student_entry["percentile"],
                }

        return Response(response_data, status=status.HTTP_200_OK)


class SubjectLeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, mockset_id: int, subject_code: str):
        mockset = MockSet.objects.filter(pk=mockset_id).first()
        if not mockset:
            raise NotFound("Mockset not found.")
        if mockset.is_adaptive:
            raise NotFound("Leaderboard is not available for adaptive mocksets.")

        normalized_subject = subject_code.upper()
        if not Subject.objects.filter(code=normalized_subject).exists():
            raise NotFound("Subject not found.")

        role = get_user_role(request.user)
        if role == "ADMIN":
            pass
        elif role == "STAFF":
            _assert_staff_mockset_access(request.user, mockset)
        elif role == "STUDENT":
            if not mockset.is_published:
                raise PermissionDenied("Students can view leaderboards only for published mocksets.")
        else:
            raise PermissionDenied("You are not allowed to access leaderboard data.")

        ranked_attempts = calculate_subject_ranks(mockset, normalized_subject)
        top_ranked_attempts = ranked_attempts[:100]

        response_data = {
            "mockset_id": mockset.id,
            "subject": normalized_subject,
            "total_participants": len(ranked_attempts),
            "ranked": top_ranked_attempts,
        }

        if role == "STUDENT":
            student_entry = next(
                (entry for entry in ranked_attempts if entry["student_id"] == request.user.id),
                None,
            )
            in_top_100 = any(
                entry["student_id"] == request.user.id for entry in top_ranked_attempts
            )

            if student_entry and not in_top_100:
                response_data["student_rank"] = {
                    "rank": student_entry["rank"],
                    "subject_score": student_entry["subject_score"],
                    "best_attempt_id": student_entry["best_attempt_id"],
                    "attempt_number": student_entry["attempt_number"],
                    "percentile": student_entry["percentile"],
                }

        return Response(response_data, status=status.HTTP_200_OK)


class MyAttemptsView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        attempts = list(
            StudentAttempt.objects.select_related("mockset")
            .filter(student=request.user)
            .order_by("-started_at")
        )

        best_attempt_id_by_mockset = {}
        submitted_attempts = [attempt for attempt in attempts if attempt.is_submitted]
        submitted_attempts.sort(
            key=lambda attempt: (
                attempt.mockset_id,
                -attempt.total_score,
                attempt.submitted_at or attempt.started_at,
                attempt.id,
            )
        )
        for attempt in submitted_attempts:
            if attempt.mockset_id not in best_attempt_id_by_mockset:
                best_attempt_id_by_mockset[attempt.mockset_id] = attempt.id

        mockset_ids = {attempt.mockset_id for attempt in attempts}
        subject_codes_by_mockset = {}

        if mockset_ids:
            subject_rows = MockSetQuestion.objects.filter(mockset_id__in=mockset_ids).values_list(
                "mockset_id",
                "question__subject__code",
            )
            for mockset_id, subject_code in subject_rows:
                subject_codes_by_mockset.setdefault(mockset_id, set()).add(subject_code)

        response_data = []
        for attempt in attempts:
            subject_codes = sorted(subject_codes_by_mockset.get(attempt.mockset_id, set()))
            response_data.append(
                {
                    "attempt_id": attempt.id,
                    "attempt_number": attempt.attempt_number,
                    "mockset_id": attempt.mockset_id,
                    "mockset_title": attempt.mockset.name,
                    "subject": ",".join(subject_codes) if subject_codes else "N/A",
                    "total_score": attempt.total_score,
                    "is_submitted": attempt.is_submitted,
                    "is_adaptive": attempt.mockset.is_adaptive,
                    "is_best_attempt": (
                        attempt.id == best_attempt_id_by_mockset.get(attempt.mockset_id)
                    ),
                    "started_at": attempt.started_at,
                    "submitted_at": attempt.submitted_at,
                }
            )

        return Response(response_data, status=status.HTTP_200_OK)


class MyPerformanceView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        submitted_attempts = list(
            StudentAttempt.objects.filter(student=request.user, is_submitted=True).order_by(
                "submitted_at",
                "id",
            )
        )

        if not submitted_attempts:
            return Response(
                {
                    "total_attempts": 0,
                    "best_score": 0.0,
                    "average_score": 0.0,
                    "latest_score": 0.0,
                    "improvement_trend": "STABLE",
                    "weakest_subject": None,
                    "strongest_subject": None,
                },
                status=status.HTTP_200_OK,
            )

        scores = [attempt.total_score for attempt in submitted_attempts]
        total_attempts = len(submitted_attempts)
        best_score = max(scores)
        average_score = sum(scores) / total_attempts
        latest_score = submitted_attempts[-1].total_score

        recent_three = scores[-3:]
        previous_three = scores[-6:-3]
        if not recent_three or not previous_three:
            trend = "STABLE"
        else:
            recent_average = sum(recent_three) / len(recent_three)
            previous_average = sum(previous_three) / len(previous_three)
            if recent_average > previous_average:
                trend = "UP"
            elif recent_average < previous_average:
                trend = "DOWN"
            else:
                trend = "STABLE"

        subject_profile = get_student_subject_profile(
            request.user,
            include_adaptive=True,
        )

        return Response(
            {
                "total_attempts": total_attempts,
                "best_score": best_score,
                "average_score": average_score,
                "latest_score": latest_score,
                "improvement_trend": trend,
                "weakest_subject": subject_profile["weakest_subject"],
                "strongest_subject": subject_profile["strongest_subject"],
            },
            status=status.HTTP_200_OK,
        )


class AdaptivePracticeView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def post(self, request):
        try:
            payload = generate_adaptive_practice(
                request.user,
                total_questions=ADAPTIVE_TOTAL_QUESTIONS,
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(payload, status=status.HTTP_201_CREATED)


class MockSetAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, mockset_id: int):
        mockset = MockSet.objects.filter(pk=mockset_id).first()
        if not mockset:
            raise NotFound("Mockset not found.")

        role = get_user_role(request.user)
        if role == "ADMIN":
            pass
        elif role == "STAFF":
            _assert_staff_mockset_access(request.user, mockset)
        else:
            raise PermissionDenied("You are not allowed to access analytics data.")

        all_attempts = StudentAttempt.objects.filter(mockset=mockset)
        submitted_attempts = all_attempts.filter(is_submitted=True)
        best_attempts = get_best_submitted_attempts(mockset)

        best_scores = [attempt.total_score for attempt in best_attempts]
        best_average_score = (
            sum(best_scores) / len(best_scores) if best_scores else 0.0
        )
        highest_score = max(best_scores) if best_scores else 0.0
        lowest_score = min(best_scores) if best_scores else 0.0

        question_stats_map = {}
        question_order_map = {}
        total_attempted_answers = 0
        total_correct_answers = 0
        subject_score_totals = {}
        subject_score_counts = {}
        max_possible_subject_scores = {}

        reference_attempt = submitted_attempts.order_by("submitted_at", "id").first()
        if reference_attempt:
            reference_questions = (
                reference_attempt.snapshot_data.get("questions", [])
            )
            for question_data in reference_questions:
                subject_code = question_data.get("subject")
                if not subject_code:
                    continue
                marks = float(question_data.get("marks", 0.0))
                max_possible_subject_scores[subject_code] = (
                    max_possible_subject_scores.get(subject_code, 0.0) + marks
                )

        for attempt in best_attempts:
            snapshot_questions = attempt.snapshot_data.get("questions", [])
            subject_breakdown = (
                attempt.snapshot_data.get("summary", {}).get("subject_breakdown", {})
            )
            for subject_code, subject_data in subject_breakdown.items():
                subject_score_totals[subject_code] = subject_score_totals.get(
                    subject_code,
                    0.0,
                ) + float(subject_data.get("score", 0.0))
                subject_score_counts[subject_code] = (
                    subject_score_counts.get(subject_code, 0) + 1
                )

            for question_data in snapshot_questions:
                question_id = question_data.get("question_id")
                if question_id is None:
                    continue

                order = int(question_data.get("order", 0))
                if question_id not in question_order_map:
                    question_order_map[question_id] = order
                else:
                    question_order_map[question_id] = min(question_order_map[question_id], order)

                selected_answer = question_data.get("selected_answer")
                attempted = bool(str(selected_answer or "").strip())
                is_correct = attempted and float(question_data.get("marks_awarded", 0)) > 0

                question_stats = question_stats_map.setdefault(
                    question_id,
                    {"total_attempted": 0, "correct_attempted": 0},
                )
                if attempted:
                    question_stats["total_attempted"] += 1
                    total_attempted_answers += 1

                if is_correct:
                    question_stats["correct_attempted"] += 1
                    total_correct_answers += 1

        question_level_stats = []
        question_ids = sorted(
            question_order_map.keys(),
            key=lambda question_id: (question_order_map.get(question_id, 0), question_id),
        )
        for question_id in question_ids:
            row = question_stats_map.get(question_id)
            total_attempted = row["total_attempted"] if row else 0
            correct_attempted = row["correct_attempted"] if row else 0
            correct_percentage = (
                (correct_attempted / total_attempted) * 100 if total_attempted > 0 else 0.0
            )
            question_level_stats.append(
                {
                    "question_id": question_id,
                    "correct_percentage": round(correct_percentage, 2),
                    "total_attempted": total_attempted,
                }
            )

        average_accuracy = (
            (total_correct_answers / total_attempted_answers) * 100
                if total_attempted_answers > 0
                else 0.0
        )

        subject_wise_average = {}
        subject_difficulty_index = {}
        subject_codes = sorted(set(max_possible_subject_scores.keys()) | set(subject_score_totals.keys()))
        for subject_code in subject_codes:
            total_score = subject_score_totals.get(subject_code, 0.0)
            count = subject_score_counts.get(subject_code, 0)
            average_score = (total_score / count) if count > 0 else 0.0
            max_possible = max_possible_subject_scores.get(subject_code, 0.0)
            difficulty_index = 0.0
            if max_possible > 0:
                difficulty_index = 1 - (average_score / max_possible)

            subject_wise_average[subject_code] = round(average_score, 2)
            subject_difficulty_index[subject_code] = round(difficulty_index, 4)

        return Response(
            {
                "total_attempts": all_attempts.count(),
                "submitted_attempts": submitted_attempts.count(),
                "unique_participants": len(best_attempts),
                "best_average_score": best_average_score,
                "average_score": best_average_score,
                "highest_score": highest_score,
                "lowest_score": lowest_score,
                "average_accuracy_percentage": round(average_accuracy, 2),
                "scoring_basis": "best_attempt_per_student_snapshot",
                "subject_wise_average": subject_wise_average,
                "subject_difficulty_index": subject_difficulty_index,
                "question_level_stats": question_level_stats,
            },
            status=status.HTTP_200_OK,
        )


class DifficultyCalibrationView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        submitted_attempts = StudentAttempt.objects.filter(
            is_submitted=True,
            mockset__is_adaptive=False,
        ).only("snapshot_data")

        calibration_counts = defaultdict(
            lambda: {
                "1": {"attempted": 0, "correct": 0},
                "2": {"attempted": 0, "correct": 0},
                "3": {"attempted": 0, "correct": 0},
            }
        )

        for attempt in submitted_attempts.iterator():
            snapshot_questions = attempt.snapshot_data.get("questions", [])
            for question_data in snapshot_questions:
                subject_code = question_data.get("subject")
                difficulty = str(question_data.get("difficulty", ""))

                if not subject_code or difficulty not in {"1", "2", "3"}:
                    continue

                selected_answer = question_data.get("selected_answer")
                is_attempted = bool(str(selected_answer or "").strip())
                if not is_attempted:
                    continue

                calibration_counts[subject_code][difficulty]["attempted"] += 1
                if float(question_data.get("marks_awarded", 0.0)) > 0:
                    calibration_counts[subject_code][difficulty]["correct"] += 1

        response_data = {}
        subject_codes = sorted(
            set(Subject.objects.values_list("code", flat=True)) | set(calibration_counts.keys())
        )
        for subject_code in subject_codes:
            subject_row = {}
            for difficulty in ("1", "2", "3"):
                counts = calibration_counts[subject_code][difficulty]
                attempted = counts["attempted"]
                correct = counts["correct"]
                subject_row[difficulty] = round((correct / attempted) * 100, 2) if attempted else 0.0
            response_data[subject_code] = subject_row

        return Response(response_data, status=status.HTTP_200_OK)
