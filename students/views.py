
from rest_framework import generics

from .models import Student, Enrollment
from .serializers import (
    StudentSerializer,
    EnrollmentSerializer
)

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsAdministratorOrStaff,
    IsCollegeAdministrator,
    is_college_admin,
)

from rest_framework.response import Response
from rest_framework import status

def get_student_queryset_for_user(user):
    """
    Return only the student records the user is
    authorised to access.
    """

    if is_college_admin(user):
        return Student.objects.all()

    profile = getattr(user, 'profile', None)

    if not profile:
        return Student.objects.none()

    if profile.role == 'STAFF':
        return Student.objects.all()

    if profile.role == 'STUDENT' and profile.student_id:
        return Student.objects.filter(
            id=profile.student_id
        )

    return Student.objects.none()


def get_enrollment_queryset_for_user(user):
    """
    Administrators and staff can view all enrollments.
    Students can view only their own enrollments.
    """

    queryset = Enrollment.objects.select_related(
        'student',
        'course'
    )

    if is_college_admin(user):
        return queryset.all()

    profile = getattr(user, 'profile', None)

    if not profile:
        return queryset.none()

    if profile.role == 'STAFF':
        return queryset.all()

    if profile.role == 'STUDENT' and profile.student_id:
        return queryset.filter(
            student_id=profile.student_id
        )

    return queryset.none()


class StudentListCreateView(generics.ListCreateAPIView):

    serializer_class = StudentSerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            permission_classes = [IsAdministratorOrStaff]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [
            permission()
            for permission in permission_classes
        ]

    def get_queryset(self):

        return get_student_queryset_for_user(
            self.request.user
        )

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        student = serializer.save()

        return Response({

            'message': 'Student registered and login account created successfully.',

            'student': StudentSerializer(student).data,

            'username': student.admission_number,

            'temporary_password': student._temporary_password,

            'must_change_password': True

        }, status=status.HTTP_201_CREATED)


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = StudentSerializer

    def get_permissions(self):

        if self.request.method == 'DELETE':
            permission_classes = [IsCollegeAdministrator]

        elif self.request.method in ['PUT', 'PATCH']:
            permission_classes = [IsAdministratorOrStaff]

        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [
            permission()
            for permission in permission_classes
        ]

    def get_queryset(self):

        return get_student_queryset_for_user(
            self.request.user
        )


# ENROLLMENT LIST AND CREATE

class EnrollmentListCreateView(generics.ListCreateAPIView):

    serializer_class = EnrollmentSerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            permission_classes = [IsAdministratorOrStaff]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [
            permission()
            for permission in permission_classes
        ]

    def get_queryset(self):

        return get_enrollment_queryset_for_user(
            self.request.user
        )


# ENROLLMENT DETAIL, UPDATE AND DELETE

class EnrollmentDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = EnrollmentSerializer

    def get_permissions(self):

        if self.request.method == 'DELETE':
            permission_classes = [IsCollegeAdministrator]

        elif self.request.method in ['PUT', 'PATCH']:
            permission_classes = [IsAdministratorOrStaff]

        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [
            permission()
            for permission in permission_classes
        ]

    def get_queryset(self):

        return get_enrollment_queryset_for_user(
            self.request.user
        )
