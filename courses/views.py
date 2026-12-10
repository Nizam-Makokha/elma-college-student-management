
from rest_framework import generics

from .models import Course
from .serializers import CourseSerializer

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsCollegeAdministrator,
    is_college_admin,
)


def get_course_queryset_for_user(user):
    """
    Administrators and staff see all courses.
    Students see active courses only.
    """

    if is_college_admin(user):
        return Course.objects.all()

    profile = getattr(user, 'profile', None)

    if not profile:
        return Course.objects.none()

    if profile.role == 'STAFF':
        return Course.objects.all()

    if profile.role == 'STUDENT':
        return Course.objects.filter(status=True)

    return Course.objects.none()


class CourseListCreateView(generics.ListCreateAPIView):

    serializer_class = CourseSerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            permission_classes = [IsCollegeAdministrator]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [
            permission()
            for permission in permission_classes
        ]

    def get_queryset(self):

        return get_course_queryset_for_user(
            self.request.user
        )


class CourseDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = CourseSerializer

    def get_permissions(self):

        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            permission_classes = [IsCollegeAdministrator]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [
            permission()
            for permission in permission_classes
        ]

    def get_queryset(self):

        return get_course_queryset_for_user(
            self.request.user
        )
