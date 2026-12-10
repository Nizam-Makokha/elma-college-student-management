
from rest_framework.permissions import BasePermission


def is_active_authenticated_user(user):
    """
    Check whether the user is authenticated and active.
    """
    return bool(
        user
        and user.is_authenticated
        and user.is_active
    )


def has_completed_password_setup(user):
    """
    Check whether the user is allowed to access college features.

    Superusers are not subject to temporary-password restrictions.
    Other users must complete their mandatory password change.
    """
    if not is_active_authenticated_user(user):
        return False

    if user.is_superuser:
        return True

    profile = getattr(user, 'profile', None)

    return bool(
        profile
        and not profile.must_change_password
    )


def is_college_admin(user):
    """
    Only Django superusers who are active can administer the college.
    """
    return bool(
        has_completed_password_setup(user)
        and user.is_superuser
    )


def has_profile_role(user, role):
    """
    Check the user's assigned role and password setup status.
    """
    if not has_completed_password_setup(user):
        return False

    if user.is_superuser:
        return False

    profile = getattr(user, 'profile', None)

    return bool(
        profile
        and profile.role == role
    )


class IsActiveAuthenticatedUser(BasePermission):
    """
    Authenticated users who have completed mandatory password setup.
    """

    message = (
        "You must complete your mandatory password change "
        "before accessing this feature."
    )

    def has_permission(self, request, view):
        return has_completed_password_setup(request.user)


class IsCollegeAdministrator(BasePermission):
    """
    Only college administrators can perform this action.
    """

    message = "Only college administrators can perform this action."

    def has_permission(self, request, view):
        return is_college_admin(request.user)


class IsStaffUser(BasePermission):
    """
    Only active staff members who have completed password setup.
    """

    message = "Only staff members can perform this action."

    def has_permission(self, request, view):
        return has_profile_role(request.user, 'STAFF')


class IsStudentUser(BasePermission):
    """
    Only active student members who have completed password setup.
    """

    message = "Only students can perform this action."

    def has_permission(self, request, view):
        return has_profile_role(request.user, 'STUDENT')


class IsAdministratorOrStaff(BasePermission):
    """
    Administrators and staff members who have completed password setup.
    """

    message = "Only administrators and staff members can perform this action."

    def has_permission(self, request, view):
        user = request.user

        return bool(
            is_college_admin(user)
            or has_profile_role(user, 'STAFF')
        )
