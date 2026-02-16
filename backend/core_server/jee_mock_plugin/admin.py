from django.contrib import admin

from core_server.jee_mock_plugin.models import (
    MockSet,
    MockSetQuestion,
    Question,
    StaffSubjectAssignment,
    StudentAnswer,
    StudentAttempt,
    Subject,
)


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ("name", "code")
    search_fields = ("name", "code")


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "subject",
        "question_type",
        "difficulty",
        "marks",
        "negative_marks",
        "updated_at",
    )
    list_filter = ("subject", "question_type", "difficulty")
    search_fields = ("question_text", "correct_answer")


class MockSetQuestionInline(admin.TabularInline):
    model = MockSetQuestion
    extra = 1


@admin.register(MockSet)
class MockSetAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "total_marks",
        "duration_minutes",
        "max_attempts",
        "is_published",
        "is_adaptive",
        "adaptive_owner",
        "created_at",
    )
    search_fields = ("name",)
    inlines = [MockSetQuestionInline]


@admin.register(MockSetQuestion)
class MockSetQuestionAdmin(admin.ModelAdmin):
    list_display = ("mockset", "order", "question")
    list_filter = ("mockset", "question__subject", "question__question_type")
    search_fields = ("mockset__name", "question__question_text")


@admin.register(StaffSubjectAssignment)
class StaffSubjectAssignmentAdmin(admin.ModelAdmin):
    list_display = ("user", "subject")
    list_filter = ("subject",)
    search_fields = ("user__username", "user__email", "subject__code")


@admin.register(StudentAttempt)
class StudentAttemptAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "student",
        "mockset",
        "attempt_number",
        "is_submitted",
        "total_score",
        "time_remaining_seconds",
        "started_at",
        "submitted_at",
    )
    list_filter = ("is_submitted", "mockset")
    search_fields = ("student__username", "student__email", "mockset__name")
    readonly_fields = ("snapshot_data",)


@admin.register(StudentAnswer)
class StudentAnswerAdmin(admin.ModelAdmin):
    list_display = ("attempt", "question", "selected_answer", "is_correct", "marks_awarded")
    list_filter = ("is_correct", "question__subject", "question__question_type")
    search_fields = ("attempt__student__username", "question__question_text", "selected_answer")
