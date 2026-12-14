
from rest_framework import generics
from rest_framework.permissions import SAFE_METHODS

from .models import ClassGroup, TimetableSession
from .serializers import (
    ClassGroupSerializer,
    TimetableSessionSerializer
)

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsAdministratorOrStaff,
    IsCollegeAdministrator,
    is_college_admin
)

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from students.models import Enrollment


def get_class_group_queryset(user):

    queryset = ClassGroup.objects.select_related(
        'course'
    ).prefetch_related(
        'enrollments'
    )

    if is_college_admin(user):
        return queryset

    profile = getattr(user, 'profile', None)

    if not profile:
        return queryset.none()

    if profile.role == 'STAFF':
        return queryset

    if profile.role == 'STUDENT' and profile.student_id:
        return queryset.filter(
            enrollments__student_id=profile.student_id,
            enrollments__status='active'
        ).distinct()

    return queryset.none()


def get_timetable_queryset(user):

    queryset = TimetableSession.objects.select_related(
        'class_group',
        'class_group__course',
        'instructor'
    )

    if is_college_admin(user):
        return queryset

    profile = getattr(user, 'profile', None)

    if not profile:
        return queryset.none()

    if profile.role == 'STAFF':
        return queryset

    if profile.role == 'STUDENT' and profile.student_id:
        return queryset.filter(
            class_group__enrollments__student_id=profile.student_id,
            class_group__enrollments__status='active',
            class_group__status='active'
        ).distinct()

    return queryset.none()


class ClassGroupListCreateView(generics.ListCreateAPIView):

    serializer_class = ClassGroupSerializer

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

        return get_class_group_queryset(
            self.request.user
        )


class ClassGroupDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = ClassGroupSerializer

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

        return get_class_group_queryset(
            self.request.user
        )


class TimetableSessionListCreateView(generics.ListCreateAPIView):

    serializer_class = TimetableSessionSerializer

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

        queryset = get_timetable_queryset(
            self.request.user
        )

        class_group_id = self.request.query_params.get(
            'class_group'
        )

        day = self.request.query_params.get('day')

        if class_group_id:
            queryset = queryset.filter(
                class_group_id=class_group_id
            )

        if day:
            queryset = queryset.filter(day=day.lower())

        return queryset


class TimetableSessionDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = TimetableSessionSerializer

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

        return get_timetable_queryset(
            self.request.user
        )



class EnrollmentClassAssignmentView(APIView):
    permission_classes = [IsAdministratorOrStaff]

    @transaction.atomic
    def post(self, request, enrollment_id):
        # Validate the supplied class ID.
        try:
            class_group_id = int(request.data.get('class_group'))
        except (TypeError, ValueError):
            return Response(
                {'class_group': 'A valid class ID is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Lock the records while processing the assignment.
        enrollment = get_object_or_404(
            Enrollment.objects.select_for_update().select_related(
                'student', 'course'
            ),
            pk=enrollment_id
        )

        class_group = get_object_or_404(
            ClassGroup.objects.select_for_update().select_related('course'),
            pk=class_group_id
        )

        # Only active enrollments can be assigned.
        if enrollment.status != 'active':
            return Response(
                {'error': 'Only active enrollments can be assigned to a class.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # The class must be active.
        if class_group.status != 'active':
            return Response(
                {'error': 'Students cannot be assigned to an inactive class.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # The course must be active.
        if not class_group.course.status:
            return Response(
                {'error': 'Students cannot be assigned to a class whose course is inactive.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # The enrollment and class must belong to the same course.
        if enrollment.course_id != class_group.course_id:
            return Response(
                {'error': 'This class does not belong to the student enrollment course.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Avoid counting the current enrollment when checking capacity.
        current_class_id = enrollment.class_group_id

        if current_class_id != class_group.id:
            enrolled_count = Enrollment.objects.filter(
                class_group=class_group,
                status='active'
            ).count()

            if enrolled_count >= class_group.capacity:
                return Response(
                    {'error': 'This class has reached its maximum capacity.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Assign the enrollment to the selected class.
        if current_class_id != class_group.id:
            enrollment.class_group = class_group
            enrollment.save(update_fields=['class_group'])

        return Response(
            {
                'message': 'Student successfully assigned to class.',
                'enrollment_id': enrollment.id,
                'student_name': enrollment.student.name,
                'admission_number': enrollment.student.admission_number,
                'course_name': enrollment.course.name,
                'class_group_id': class_group.id,
                'class_name': class_group.name,
                'class_code': class_group.code,
                'capacity': class_group.capacity,
            },
            status=status.HTTP_200_OK
        )
