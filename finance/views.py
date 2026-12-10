
from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import BasePermission
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsAdministratorOrStaff,
    IsCollegeAdministrator,
    is_college_admin,
    has_profile_role,
)

from .models import FeeInvoice, Payment
from .serializers import (
    FeeInvoiceSerializer,
    PaymentSerializer,
)


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def get_finance_access_queryset(user, queryset):
    """
    Administrators and staff can access all financial records.
    Students can only access their own financial records.
    Other users cannot access financial records.
    """

    if is_college_admin(user) or has_profile_role(user, 'STAFF'):
        return queryset

    if has_profile_role(user, 'STUDENT'):
        profile = getattr(user, 'profile', None)

        if profile and profile.student_id:
            return queryset.filter(
                enrollment__student_id=profile.student_id
            )

    return queryset.none()


# --------------------------------------------------
# FEE INVOICE LIST AND CREATE
# --------------------------------------------------

class FeeInvoiceListCreateView(generics.ListCreateAPIView):

    serializer_class = FeeInvoiceSerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsAdministratorOrStaff()]

        return [IsActiveAuthenticatedUser()]

    def get_queryset(self):

        queryset = FeeInvoice.objects.select_related(
            'enrollment',
            'enrollment__student',
            'enrollment__course',
        ).prefetch_related('payments')

        return get_finance_access_queryset(
            self.request.user,
            queryset
        )


# --------------------------------------------------
# FEE INVOICE DETAIL
# --------------------------------------------------

class FeeInvoiceDetailView(generics.RetrieveAPIView):

    serializer_class = FeeInvoiceSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    def get_queryset(self):

        queryset = FeeInvoice.objects.select_related(
            'enrollment',
            'enrollment__student',
            'enrollment__course',
        ).prefetch_related('payments')

        return get_finance_access_queryset(
            self.request.user,
            queryset
        )


# --------------------------------------------------
# CANCEL FEE INVOICE
# --------------------------------------------------

class FeeInvoiceCancelView(APIView):

    permission_classes = [IsCollegeAdministrator]

    def post(self, request, pk):

        with transaction.atomic():

            invoice = get_object_or_404(
                FeeInvoice.objects.select_for_update(),
                pk=pk
            )

            if invoice.status == 'cancelled':
                return Response(
                    {
                        'detail': 'This invoice has already been cancelled.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            total_paid = invoice.payments.aggregate(
                total=Sum('amount')
            )['total'] or 0

            if total_paid > 0:
                return Response(
                    {
                        'detail': (
                            'An invoice with recorded payments cannot be '
                            'cancelled. A payment reversal or refund must '
                            'be handled first.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            invoice.status = 'cancelled'

            invoice.save(
                update_fields=['status', 'updated_at']
            )

        return Response(
            {
                'detail': 'Invoice cancelled successfully.',
                'invoice_number': invoice.invoice_number,
                'status': invoice.status,
            },
            status=status.HTTP_200_OK
        )


# --------------------------------------------------
# PAYMENT LIST AND CREATE
# --------------------------------------------------

class PaymentListCreateView(generics.ListCreateAPIView):

    serializer_class = PaymentSerializer

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsAdministratorOrStaff()]

        return [IsActiveAuthenticatedUser()]

    def get_queryset(self):

        queryset = Payment.objects.select_related(
            'invoice',
            'invoice__enrollment',
            'invoice__enrollment__student',
            'recorded_by',
        )

        if is_college_admin(self.request.user) or has_profile_role(
            self.request.user, 'STAFF'
        ):
            return queryset

        if has_profile_role(self.request.user, 'STUDENT'):
            profile = getattr(self.request.user, 'profile', None)

            if profile and profile.student_id:
                return queryset.filter(
                    invoice__enrollment__student_id=profile.student_id
                )

        return queryset.none()
    
    #payment detail view(read onl)
class PaymentDetailView(generics.RetrieveAPIView):

    serializer_class = PaymentSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    def get_queryset(self):

        queryset = Payment.objects.select_related(
            'invoice',
            'invoice__enrollment',
            'invoice__enrollment__student',
            'invoice__enrollment__course',
            'recorded_by',
        )

        if is_college_admin(self.request.user) or has_profile_role(
            self.request.user, 'STAFF'
        ):
            return queryset

        if has_profile_role(self.request.user, 'STUDENT'):
            profile = getattr(self.request.user, 'profile', None)

            if profile and profile.student_id:
                return queryset.filter(
                    invoice__enrollment__student_id=profile.student_id
                )

        return queryset.none()
