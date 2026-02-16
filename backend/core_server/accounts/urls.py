from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from core_server.accounts.views import LoginView, RegisterView, UpdateProfileView

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/me/", UpdateProfileView.as_view(), name="auth-me"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
]
