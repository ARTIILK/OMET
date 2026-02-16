from collections import defaultdict
from math import isclose

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Max, Q


class Subject(models.Model):
    name = models.CharField(max_length=50, unique=True)
    code = models.CharField(max_length=10, unique=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class Question(models.Model):
    TYPE_MCQ = "MCQ"
    TYPE_NUM = "NUM"

    QUESTION_TYPES = [
        (TYPE_MCQ, "Multiple Choice"),
        (TYPE_NUM, "Numerical"),
    ]
    DIFFICULTY_EASY = 1
    DIFFICULTY_MEDIUM = 2
    DIFFICULTY_HARD = 3
    DIFFICULTY_CHOICES = [
        (DIFFICULTY_EASY, "Easy"),
        (DIFFICULTY_MEDIUM, "Medium"),
        (DIFFICULTY_HARD, "Hard"),
    ]

    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="questions")
    question_type = models.CharField(max_length=10, choices=QUESTION_TYPES)
    difficulty = models.IntegerField(default=DIFFICULTY_MEDIUM, choices=DIFFICULTY_CHOICES)
    question_text = models.TextField()
    options = models.JSONField(null=True, blank=True)
    correct_answer = models.CharField(max_length=255)
    marks = models.FloatField(default=4)
    negative_marks = models.FloatField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["subject__code", "id"]
        indexes = [
            models.Index(fields=["subject", "difficulty"], name="question_subj_diff_idx"),
        ]

    def clean(self):
        errors = {}

        if self.question_type == self.TYPE_MCQ and self.options is None:
            errors["options"] = "MCQ questions must provide options."

        if self.question_type == self.TYPE_NUM and self.options is not None:
            errors["options"] = "Numerical questions must not have options."

        if not str(self.correct_answer).strip():
            errors["correct_answer"] = "Correct answer is required."

        if self.negative_marks > self.marks:
            errors["negative_marks"] = "Negative marks cannot exceed marks."

        if errors:
            raise ValidationError(errors)

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.subject.code} [{self.question_type}] Q{self.pk or 'new'}"


class MockSet(models.Model):
    REQUIRED_SUBJECT_CODES = ("PHY", "CHEM", "MATH")
    REQUIRED_BY_TYPE = {
        Question.TYPE_MCQ: 20,
        Question.TYPE_NUM: 5,
    }
    REQUIRED_TOTAL_QUESTIONS = 75

    name = models.CharField(max_length=150)
    total_marks = models.FloatField()
    duration_minutes = models.IntegerField(default=180)
    max_attempts = models.IntegerField(null=True, blank=True)
    is_published = models.BooleanField(default=False)
    is_adaptive = models.BooleanField(default=False)
    adaptive_owner = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="adaptive_mocksets",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "id"]
        indexes = [
            models.Index(fields=["is_adaptive"], name="mockset_is_adaptive_idx"),
        ]

    def _linked_questions(self):
        if not self.pk:
            return []
        return [
            item.question
            for item in self.mock_questions.select_related("question__subject").all()
        ]

    def clean(self):
        if not self.pk:
            return

        linked_questions = self._linked_questions()
        errors = defaultdict(list)
        question_count = len(linked_questions)

        if self.max_attempts is not None and self.max_attempts <= 0:
            errors["max_attempts"].append("max_attempts must be greater than 0.")

        if self.is_adaptive and not self.adaptive_owner_id:
            errors["adaptive_owner"].append("Adaptive mocksets must have an owner.")

        if self.is_adaptive:
            if question_count > 0:
                marks_sum = sum(question.marks for question in linked_questions)
                if not isclose(self.total_marks, marks_sum, abs_tol=1e-6):
                    errors["total_marks"].append(
                        f"total_marks must equal the sum of linked question marks ({marks_sum})."
                    )

            if errors:
                raise ValidationError(dict(errors))
            return

        if question_count != self.REQUIRED_TOTAL_QUESTIONS:
            errors["mock_questions"].append(
                f"MockSet must contain exactly {self.REQUIRED_TOTAL_QUESTIONS} "
                f"questions. Found {question_count}."
            )

        subject_type_counts = {
            code: {Question.TYPE_MCQ: 0, Question.TYPE_NUM: 0}
            for code in self.REQUIRED_SUBJECT_CODES
        }

        for question in linked_questions:
            subject_code = question.subject.code
            if subject_code not in subject_type_counts:
                errors["mock_questions"].append(
                    f"Unsupported subject code '{subject_code}' in linked questions."
                )
                continue

            if question.question_type not in self.REQUIRED_BY_TYPE:
                errors["mock_questions"].append(
                    f"Unsupported question type '{question.question_type}' detected."
                )
                continue

            subject_type_counts[subject_code][question.question_type] += 1

        for subject_code in self.REQUIRED_SUBJECT_CODES:
            for question_type, required_count in self.REQUIRED_BY_TYPE.items():
                actual_count = subject_type_counts[subject_code][question_type]
                if actual_count != required_count:
                    errors["mock_questions"].append(
                        f"{subject_code} must have {required_count} {question_type} "
                        f"questions. Found {actual_count}."
                    )

        marks_sum = sum(question.marks for question in linked_questions)
        if not isclose(self.total_marks, marks_sum, abs_tol=1e-6):
            errors["total_marks"].append(
                f"total_marks must equal the sum of linked question marks ({marks_sum})."
            )

        if errors:
            raise ValidationError(dict(errors))

    def __str__(self) -> str:
        return self.name


class MockSetQuestion(models.Model):
    mockset = models.ForeignKey(
        MockSet, on_delete=models.CASCADE, related_name="mock_questions"
    )
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    order = models.PositiveIntegerField()

    class Meta:
        ordering = ["mockset_id", "order"]
        constraints = [
            models.UniqueConstraint(
                fields=["mockset", "question"],
                name="unique_question_per_mockset",
            ),
            models.UniqueConstraint(
                fields=["mockset", "order"],
                name="unique_order_per_mockset",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.mockset.name} - #{self.order} ({self.question_id})"


class StaffSubjectAssignment(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)

    class Meta:
        ordering = ["user_id"]

    def clean(self):
        try:
            role = self.user.profile.role
        except Exception:  # pragma: no cover - defensive for missing profile relation
            role = None
        if role != "STAFF":
            raise ValidationError({"user": "Only users with STAFF role can be assigned."})

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.user.username} -> {self.subject.code}"


class StudentAttempt(models.Model):
    student = models.ForeignKey(User, on_delete=models.CASCADE)
    mockset = models.ForeignKey(MockSet, on_delete=models.CASCADE)
    attempt_number = models.IntegerField(default=1, editable=False)
    started_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    is_submitted = models.BooleanField(default=False)
    total_score = models.FloatField(default=0)
    time_remaining_seconds = models.IntegerField()
    snapshot_data = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-started_at", "id"]
        indexes = [
            models.Index(fields=["mockset", "is_submitted"], name="attempt_mock_sub_idx"),
            models.Index(fields=["student", "mockset"], name="attempt_student_mock_idx"),
            models.Index(fields=["student", "mockset", "total_score"], name="attempt_stu_mock_score_idx"),
            models.Index(fields=["mockset", "total_score"], name="attempt_mock_score_idx"),
            models.Index(
                fields=["mockset", "total_score", "submitted_at"],
                name="attempt_mock_score_subat_idx",
            ),
            models.Index(
                fields=["student", "submitted_at"],
                name="attempt_stu_subat_idx",
            ),
            models.Index(
                fields=["mockset", "student"],
                name="attempt_mock_student_idx",
            ),
            models.Index(
                fields=["student", "mockset", "attempt_number"],
                name="attempt_stu_mock_num_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "mockset"],
                condition=Q(is_submitted=False),
                name="unique_active_attempt_per_student_mockset",
            ),
            models.UniqueConstraint(
                fields=["student", "mockset", "attempt_number"],
                name="unique_attempt_number_per_student_mockset",
            ),
        ]

    def clean(self):
        role = None
        try:
            role = self.student.profile.role
        except Exception:  # pragma: no cover - defensive for missing profile relation
            role = None

        if role != "STUDENT":
            raise ValidationError({"student": "Only STUDENT users can have attempts."})

        if self.mockset_id and self.mockset.max_attempts is not None and self._state.adding:
            previous_attempts = StudentAttempt.objects.filter(
                student=self.student,
                mockset=self.mockset,
            ).count()
            if previous_attempts >= self.mockset.max_attempts:
                raise ValidationError(
                    {"mockset": "Maximum attempt limit reached for this mockset."}
                )

        if not self._state.adding and self.pk:
            existing = StudentAttempt.objects.filter(pk=self.pk).first()
            if existing:
                if existing.attempt_number != self.attempt_number:
                    raise ValidationError({"attempt_number": "Attempt number is immutable."})

                if existing.is_submitted:
                    immutable_errors = {}
                    if self.total_score != existing.total_score:
                        immutable_errors["total_score"] = (
                            "Submitted attempt total_score is immutable."
                        )
                    if self.snapshot_data != existing.snapshot_data:
                        immutable_errors["snapshot_data"] = (
                            "Submitted attempt snapshot_data is immutable."
                        )
                    if self.attempt_number != existing.attempt_number:
                        immutable_errors["attempt_number"] = (
                            "Submitted attempt attempt_number is immutable."
                        )
                    if not self.is_submitted:
                        immutable_errors["is_submitted"] = (
                            "Submitted attempt cannot be reopened."
                        )

                    if immutable_errors:
                        raise ValidationError(immutable_errors)

    def save(self, *args, **kwargs):
        if self._state.adding:
            max_attempt = (
                StudentAttempt.objects.filter(student=self.student, mockset=self.mockset).aggregate(
                    max_attempt=Max("attempt_number")
                )["max_attempt"]
                or 0
            )
            self.attempt_number = max_attempt + 1

            if self.time_remaining_seconds is None:
                self.time_remaining_seconds = self.mockset.duration_minutes * 60
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"Attempt {self.id or 'new'} - {self.student_id}/{self.mockset_id}"


class StudentAnswer(models.Model):
    attempt = models.ForeignKey(
        StudentAttempt, on_delete=models.CASCADE, related_name="answers"
    )
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    selected_answer = models.CharField(max_length=255, null=True, blank=True)
    is_correct = models.BooleanField(default=False)
    marks_awarded = models.FloatField(default=0)

    class Meta:
        ordering = ["attempt_id", "question_id"]
        indexes = [
            models.Index(fields=["attempt"], name="answer_attempt_idx"),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["attempt", "question"],
                name="unique_question_per_attempt",
            )
        ]

    def clean(self):
        if self.attempt.mockset_id is None:
            return

        if self.attempt.is_submitted:
            raise ValidationError({"attempt": "Cannot modify answers for a submitted attempt."})

        if not MockSetQuestion.objects.filter(
            mockset=self.attempt.mockset,
            question=self.question,
        ).exists():
            raise ValidationError(
                {"question": "Question must belong to the attempt's mockset."}
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self.attempt.is_submitted:
            raise ValidationError({"attempt": "Cannot delete answers from a submitted attempt."})
        return super().delete(*args, **kwargs)

    def __str__(self) -> str:
        return f"Attempt {self.attempt_id} - Q{self.question_id}"
