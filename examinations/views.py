
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

from django.db import transaction

from .models import Examination, ExaminationResult, GradingScale

from .serializers import (
    ExaminationSerializer,
    ExaminationResultSerializer,
    GradingScaleSerializer,
)

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsCollegeAdministrator,
    IsAdministratorOrStaff,
    is_college_admin,
    has_profile_role,
)


def is_admin_or_staff(user):
    return bool(
        is_college_admin(user)
        or has_profile_role(user, 'STAFF')
    )


class ExaminationListCreateView(generics.ListCreateAPIView):

    serializer_class = ExaminationSerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            permission_classes = [IsAdministratorOrStaff]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]

    def get_queryset(self):

        return Examination.objects.select_related(
            'course'
        ).all()


class ExaminationDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = ExaminationSerializer

    queryset = Examination.objects.select_related('course')

    permission_classes = [IsActiveAuthenticatedUser]

    def get_permissions(self):

        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            permission_classes = [IsCollegeAdministrator]
        else:
            permission_classes = [IsActiveAuthenticatedUser]

        return [permission() for permission in permission_classes]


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
            'enrollment__course',
        )

        user = self.request.user

        if is_admin_or_staff(user):
            return queryset

        profile = getattr(user, 'profile', None)

        if profile and profile.role == 'STUDENT' and profile.student_id:
            return queryset.filter(
                enrollment__student_id=profile.student_id,
                examination__status='published',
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
            'enrollment__course',
        )

        user = self.request.user

        if is_admin_or_staff(user):
            return queryset

        profile = getattr(user, 'profile', None)

        if profile and profile.role == 'STUDENT' and profile.student_id:
            return queryset.filter(
                enrollment__student_id=profile.student_id,
                examination__status='published',
            )

        return queryset.none()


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
            examination.save(update_fields=['status', 'updated_at'])

        return Response(
            {
                'message': 'Examination results published successfully.',
                'examination_id': examination.id,
                'status': examination.status,
            },
            status=status.HTTP_200_OK
        )
        
        
class ExaminationStatusUpdateView(APIView):

    permission_classes = [IsAdministratorOrStaff]

    def patch(self, request, pk):

        examination = Examination.objects.filter(pk=pk).first()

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
                {'detail': 'Invalid examination status transition.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_status == 'completed' and not is_admin_or_staff(
            request.user
        ):
            return Response(
                {'detail': 'Permission denied.'},
                status=status.HTTP_403_FORBIDDEN
            )

        examination.status = new_status
        examination.save(update_fields=['status', 'updated_at'])

        return Response({
            'message': 'Examination status updated successfully.',
            'status': examination.status,
        })

