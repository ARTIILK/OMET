from rest_framework.permissions import BasePermission


class IsAdminUserProfile(BasePermission):
    message = "Admin role is required."

    def has_permission(self, request, view):  # noqa: ARG002
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and hasattr(user, "profile")
            and user.profile.role == "ADMIN"
        )
