from django.urls import path

from core_server.jee_mock_plugin.views import (
    AdaptivePracticeView,
    AttemptDetailView,
    AttemptReviewView,
    AssignStaffView,
    DifficultyCalibrationView,
    MockSetAnalyticsView,
    MockSetLeaderboardView,
    MockSetListView,
    MyPerformanceView,
    MyAttemptsView,
    QuestionDetailView,
    QuestionListCreateView,
    SaveAnswerView,
    StartAttemptView,
    SubjectLeaderboardView,
    SubmitAttemptView,
)

urlpatterns = [
    path("questions/", QuestionListCreateView.as_view(), name="jee-question-list-create"),
    path("questions/<int:pk>/", QuestionDetailView.as_view(), name="jee-question-detail"),
    path("mocksets/", MockSetListView.as_view(), name="jee-mockset-list"),
    path(
        "mocksets/<int:mockset_id>/leaderboard/",
        MockSetLeaderboardView.as_view(),
        name="jee-mockset-leaderboard",
    ),
    path(
        "mocksets/<int:mockset_id>/leaderboard/subject/<str:subject_code>/",
        SubjectLeaderboardView.as_view(),
        name="jee-mockset-subject-leaderboard",
    ),
    path(
        "mocksets/<int:mockset_id>/analytics/",
        MockSetAnalyticsView.as_view(),
        name="jee-mockset-analytics",
    ),
    path("mocksets/<int:mockset_id>/start/", StartAttemptView.as_view(), name="jee-start-attempt"),
    path("attempts/<int:attempt_id>/", AttemptDetailView.as_view(), name="jee-attempt-detail"),
    path(
        "attempts/<int:attempt_id>/review/",
        AttemptReviewView.as_view(),
        name="jee-attempt-review",
    ),
    path("attempts/<int:attempt_id>/answer/", SaveAnswerView.as_view(), name="jee-attempt-answer"),
    path("attempts/<int:attempt_id>/submit/", SubmitAttemptView.as_view(), name="jee-attempt-submit"),
    path("my-attempts/", MyAttemptsView.as_view(), name="jee-my-attempts"),
    path("my-performance/", MyPerformanceView.as_view(), name="jee-my-performance"),
    path("adaptive-practice/", AdaptivePracticeView.as_view(), name="jee-adaptive-practice"),
    path(
        "difficulty-calibration/",
        DifficultyCalibrationView.as_view(),
        name="jee-difficulty-calibration",
    ),
    path("assign-staff/", AssignStaffView.as_view(), name="jee-assign-staff"),
]
