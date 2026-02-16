from django.contrib.auth.models import User
from rest_framework import serializers

from core_server.jee_mock_plugin.models import (
    MockSet,
    MockSetQuestion,
    Question,
    StudentAttempt,
    StaffSubjectAssignment,
    Subject,
)
from core_server.jee_mock_plugin.permissions import get_user_role


class QuestionSerializer(serializers.ModelSerializer):
    subject = serializers.CharField(source="subject.code", read_only=True)
    subject_code = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = Question
        fields = [
            "id",
            "subject",
            "subject_code",
            "question_type",
            "difficulty",
            "question_text",
            "options",
            "correct_answer",
            "marks",
            "negative_marks",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "subject", "created_at", "updated_at"]

    def _resolve_subject(self, subject_code: str) -> Subject | None:
        return Subject.objects.filter(code__iexact=subject_code.strip()).first()

    def validate(self, attrs):
        request = self.context.get("request")
        role = get_user_role(request.user if request else None)
        subject_code = attrs.pop("subject_code", None)

        if role == "ADMIN":
            if self.instance is None and not subject_code:
                raise serializers.ValidationError(
                    {"subject_code": "subject_code is required for admin question creation."}
                )

            if subject_code:
                subject = self._resolve_subject(subject_code)
                if not subject:
                    raise serializers.ValidationError({"subject_code": "Invalid subject code."})
                attrs["subject"] = subject

        elif role == "STAFF":
            assignment = StaffSubjectAssignment.objects.filter(user=request.user).select_related(
                "subject"
            ).first()
            if not assignment:
                raise serializers.ValidationError(
                    {"detail": "Staff user must be assigned to a subject first."}
                )

            if subject_code and subject_code.strip().upper() != assignment.subject.code:
                raise serializers.ValidationError(
                    {
                        "subject_code": (
                            "Staff can only create or edit questions for their assigned subject."
                        )
                    }
                )

            attrs["subject"] = assignment.subject

        return attrs


class MockSetSerializer(serializers.ModelSerializer):
    class Meta:
        model = MockSet
        fields = [
            "id",
            "name",
            "total_marks",
            "duration_minutes",
            "max_attempts",
            "is_published",
            "is_adaptive",
            "created_at",
        ]
        read_only_fields = ["is_adaptive"]


class StaffAssignmentSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    subject_code = serializers.CharField(max_length=10)

    def validate(self, attrs):
        try:
            user = User.objects.select_related("profile").get(pk=attrs["user_id"])
        except User.DoesNotExist as exc:
            raise serializers.ValidationError({"user_id": "User not found."}) from exc

        role = get_user_role(user)
        if role != "STAFF":
            raise serializers.ValidationError({"user_id": "User must have STAFF role."})

        subject = Subject.objects.filter(code__iexact=attrs["subject_code"].strip()).first()
        if not subject:
            raise serializers.ValidationError({"subject_code": "Subject not found."})

        if StaffSubjectAssignment.objects.filter(user=user).exists():
            raise serializers.ValidationError(
                {"user_id": "Staff assignment already exists. Delete it before reassigning."}
            )

        attrs["user"] = user
        attrs["subject"] = subject
        return attrs

    def create(self, validated_data):
        return StaffSubjectAssignment.objects.create(
            user=validated_data["user"],
            subject=validated_data["subject"],
        )

    def to_representation(self, instance):
        return {
            "id": instance.id,
            "user_id": instance.user_id,
            "subject_code": instance.subject.code,
        }


class AttemptQuestionSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    order = serializers.IntegerField()
    subject = serializers.CharField()
    question_type = serializers.CharField()
    question_text = serializers.CharField()
    options = serializers.JSONField(allow_null=True)
    marks = serializers.FloatField()
    negative_marks = serializers.FloatField()
    selected_answer = serializers.CharField(allow_null=True, allow_blank=True)


class StudentAttemptSerializer(serializers.ModelSerializer):
    duration_seconds = serializers.SerializerMethodField()

    class Meta:
        model = StudentAttempt
        fields = [
            "id",
            "mockset",
            "attempt_number",
            "started_at",
            "submitted_at",
            "is_submitted",
            "total_score",
            "time_remaining_seconds",
            "duration_seconds",
        ]

    def get_duration_seconds(self, obj):
        return obj.mockset.duration_minutes * 60


class SaveAnswerSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    selected_answer = serializers.CharField(
        allow_null=True,
        allow_blank=True,
        required=False,
        default=None,
    )

    def validate(self, attrs):
        attempt = self.context["attempt"]
        question_id = attrs["question_id"]

        question_link = MockSetQuestion.objects.select_related("question").filter(
            mockset=attempt.mockset,
            question_id=question_id,
        ).first()

        if not question_link:
            raise serializers.ValidationError(
                {"question_id": "Question does not belong to this attempt's mockset."}
            )

        attrs["question"] = question_link.question
        return attrs
