from rest_framework.permissions import BasePermission

from core_server.jee_mock_plugin.models import StaffSubjectAssignment


def get_user_role(user):
    if not user or not user.is_authenticated:
        return None
    try:
        profile = user.profile
    except Exception:  # pragma: no cover - defensive for missing profile relation
        return None
    return getattr(profile, "role", None)


class IsAdmin(BasePermission):
    def has_permission(self, request, view):  # noqa: ARG002
        return get_user_role(request.user) == "ADMIN"


class IsStaff(BasePermission):
    def has_permission(self, request, view):  # noqa: ARG002
        return get_user_role(request.user) == "STAFF"


class IsStudent(BasePermission):
    def has_permission(self, request, view):  # noqa: ARG002
        return get_user_role(request.user) == "STUDENT"


class IsStaffOfSubject(BasePermission):
    message = "Staff can access only questions from their assigned subject."

    def has_object_permission(self, request, view, obj):  # noqa: ARG002
        if get_user_role(request.user) != "STAFF":
            return False

        assignment = StaffSubjectAssignment.objects.filter(user=request.user).first()
        if not assignment:
            return False

        subject_id = getattr(obj, "subject_id", None)
        return subject_id == assignment.subject_id
