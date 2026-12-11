
from django.db import transaction

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from .models import Examination, ExaminationResult, GradingScale
from .serializers import (
    ExaminationSerializer,
    ExaminationResultSerializer,
    GradingScaleSerializer,
)

from students.models import Enrollment

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsCollegeAdministrator,
    IsAdministratorOrStaff,
    is_college_admin,
    has_profile_role,
)


def is_admin_or_staff(user):
    """
    Check whether the user is a college administrator or staff member.
    """

    return bool(
        is_college_admin(user)
        or has_profile_role(user, 'STAFF')
    )


def get_student_course_ids(user):
    """
    Return courses in which the student has an active or completed
    enrollment. Cancelled enrollments are excluded.
    """

    profile = getattr(user, 'profile', None)

    if not profile or profile.role != 'STUDENT' or not profile.student_id:
        return []

    return Enrollment.objects.filter(
        student_id=profile.student_id,
        status__in=['active', 'completed']
    ).values_list('course_id', flat=True)


# ============================================================
# EXAMINATION VIEWS
# ============================================================

class ExaminationListCreateView(generics.ListCreateAPIView):
    serializer_class = ExaminationSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            permission_classes = [IsAdministratorOrStaff]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = Examination.objects.select_related('course').all()

        user = self.request.user

        if is_admin_or_staff(user):
            return queryset

        profile = getattr(user, 'profile', None)

        if profile and profile.role == 'STUDENT' and profile.student_id:
            return queryset.filter(
                course_id__in=get_student_course_ids(user),
                status__in=['scheduled', 'completed', 'published']
            )

        return queryset.none()


class ExaminationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ExaminationSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            permission_classes = [IsCollegeAdministrator]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = Examination.objects.select_related('course').all()

        user = self.request.user

        if is_admin_or_staff(user):
            return queryset

        profile = getattr(user, 'profile', None)

        if profile and profile.role == 'STUDENT' and profile.student_id:
            return queryset.filter(
                course_id__in=get_student_course_ids(user),
                status__in=['scheduled', 'completed', 'published']
            )

        return queryset.none()


# ============================================================
# GRADING SCALE VIEWS
# ============================================================

class GradingScaleListCreateView(generics.ListCreateAPIView):
    serializer_class = GradingScaleSerializer
    queryset = GradingScale.objects.all()

    def get_permissions(self):
        if self.request.method == 'POST':
            permission_classes = [IsCollegeAdministrator]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]


class GradingScaleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = GradingScaleSerializer
    queryset = GradingScale.objects.all()

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            permission_classes = [IsCollegeAdministrator]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]


# ============================================================
# EXAMINATION RESULT VIEWS
# ============================================================

class ExaminationResultListCreateView(generics.ListCreateAPIView):
    serializer_class = ExaminationResultSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            permission_classes = [IsAdministratorOrStaff]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = ExaminationResult.objects.select_related(
            'examination',
            'enrollment__student',
            'enrollment__course'
        )

        user = self.request.user

        if is_admin_or_staff(user):
            return queryset

        profile = getattr(user, 'profile', None)

        if profile and profile.role == 'STUDENT' and profile.student_id:
            return queryset.filter(
                enrollment__student_id=profile.student_id,
                examination__status='published'
            )

        return queryset.none()


class ExaminationResultDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ExaminationResultSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            permission_classes = [IsAdministratorOrStaff]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = ExaminationResult.objects.select_related(
            'examination',
            'enrollment__student',
            'enrollment__course'
        )

        user = self.request.user

        if is_admin_or_staff(user):
            return queryset

        profile = getattr(user, 'profile', None)

        if profile and profile.role == 'STUDENT' and profile.student_id:
            return queryset.filter(
                enrollment__student_id=profile.student_id,
                examination__status='published'
            )

        return queryset.none()

    def perform_update(self, serializer):
        if serializer.instance.examination.status == 'published':
            raise ValidationError(
                'Published examination results cannot be modified.'
            )

        serializer.save()

    def perform_destroy(self, instance):
        if instance.examination.status == 'published':
            raise ValidationError(
                'Published examination results cannot be deleted.'
            )

        instance.delete()


# ============================================================
# PUBLISH EXAMINATION RESULTS
# ============================================================

class PublishExaminationResultsView(APIView):
    permission_classes = [IsCollegeAdministrator]

    def post(self, request, pk):

        with transaction.atomic():

            examination = Examination.objects.select_for_update().filter(
                pk=pk
            ).first()

            if not examination:
                return Response(
                    {'detail': 'Examination not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if examination.status != 'completed':
                raise ValidationError(
                    'Only completed examinations can be published.'
                )

            if not examination.results.exists():
                raise ValidationError(
                    'Cannot publish an examination without results.'
                )

            examination.status = 'published'

            examination.save(
                update_fields=['status', 'updated_at']
            )

        return Response(
            {
                'message': 'Examination results published successfully.',
                'examination_id': examination.id,
                'status': examination.status,
            },
            status=status.HTTP_200_OK
        )


# ============================================================
# EXAMINATION STATUS MANAGEMENT
# ============================================================

class ExaminationStatusUpdateView(APIView):
    permission_classes = [IsAdministratorOrStaff]

    def patch(self, request, pk):

        with transaction.atomic():

            examination = Examination.objects.select_for_update().filter(
                pk=pk
            ).first()

            if not examination:
                return Response(
                    {'detail': 'Examination not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            new_status = request.data.get('status')

            allowed_transitions = {
                'draft': ['scheduled'],
                'scheduled': ['completed'],
                'completed': [],
                'published': [],
                'cancelled': [],
            }

            if new_status not in allowed_transitions.get(
                examination.status, []
            ):
                return Response(
                    {
                        'detail': 'Invalid examination status transition.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            examination.status = new_status

            examination.save(
                update_fields=['status', 'updated_at']
            )

        return Response(
            {
                'message': 'Examination status updated successfully.',
                'status': examination.status,
            },
            status=status.HTTP_200_OK
        )
