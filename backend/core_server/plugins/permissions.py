from rest_framework.permissions import SAFE_METHODS, BasePermission


def is_admin_user(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and hasattr(user, "profile")
        and user.profile.role == "ADMIN"
    )


class PluginAccessPermission(BasePermission):
    message = "You do not have permission for this action."

    def has_permission(self, request, view):  # noqa: ARG002
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if request.method in SAFE_METHODS:
            return True

        return is_admin_user(user)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            if is_admin_user(request.user):
                return True
            return obj.is_active

        return is_admin_user(request.user)
