
from decimal import Decimal
from uuid import uuid4

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from rest_framework import serializers

from .models import FeeInvoice, Payment


class FeeInvoiceSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='enrollment.student.name',
        read_only=True
    )

    admission_number = serializers.CharField(
        source='enrollment.student.admission_number',
        read_only=True
    )

    course_name = serializers.CharField(
        source='enrollment.course.name',
        read_only=True
    )

    total_paid = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    balance = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    payment_status = serializers.CharField(read_only=True)

    class Meta:
        model = FeeInvoice

        fields = [
            'id',
            'invoice_number',
            'enrollment',
            'student_name',
            'admission_number',
            'course_name',
            'amount',
            'description',
            'issue_date',
            'due_date',
            'status',
            'total_paid',
            'balance',
            'payment_status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'invoice_number',
            'status',
            'created_at',
            'updated_at',
        ]

    def validate_enrollment(self, enrollment):
        if enrollment.status != 'active':
            raise serializers.ValidationError(
                'An invoice can only be created for an active enrollment.'
            )

        return enrollment

    def validate(self, attrs):
        issue_date = attrs.get(
            'issue_date',
            timezone.localdate()
        )

        due_date = attrs.get('due_date')

        if due_date and due_date < issue_date:
            raise serializers.ValidationError({
                'due_date': (
                    'The due date cannot be earlier than the issue date.'
                )
            })

        return attrs

    def create(self, validated_data):
        date_part = timezone.localdate().strftime('%Y%m%d')
        unique_part = uuid4().hex[:8].upper()

        invoice_number = f'INV-{date_part}-{unique_part}'

        return FeeInvoice.objects.create(
            invoice_number=invoice_number,
            **validated_data
        )


class PaymentSerializer(serializers.ModelSerializer):

    invoice_number = serializers.CharField(
        source='invoice.invoice_number',
        read_only=True
    )

    student_name = serializers.CharField(
        source='invoice.enrollment.student.name',
        read_only=True
    )

    recorded_by_name = serializers.CharField(
        source='recorded_by.username',
        read_only=True
    )

    class Meta:
        model = Payment

        fields = [
            'id',
            'invoice',
            'invoice_number',
            'student_name',
            'amount',
            'payment_method',
            'transaction_reference',
            'payment_date',
            'recorded_by',
            'recorded_by_name',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'recorded_by',
            'created_at',
        ]

    def validate(self, attrs):
        invoice = attrs.get('invoice')
        amount = attrs.get('amount')

        if invoice.status == 'cancelled':
            raise serializers.ValidationError({
                'invoice': (
                    'Payments cannot be recorded against a cancelled invoice.'
                )
            })

        if amount and amount > invoice.balance:
            raise serializers.ValidationError({
                'amount': (
                    f'Payment exceeds the outstanding balance of '
                    f'{invoice.balance}.'
                )
            })

        return attrs

    def create(self, validated_data):

        user = self.context['request'].user

        # Remove the invoice from validated_data.
        invoice = validated_data.pop('invoice')

        with transaction.atomic():

            # Retrieve the latest invoice from the database.
            invoice = FeeInvoice.objects.select_for_update().get(
                pk=invoice.pk
            )

            if invoice.status == 'cancelled':
                raise serializers.ValidationError({
                    'invoice': (
                        'Payments cannot be recorded against a cancelled invoice.'
                    )
                })

            total_paid = invoice.payments.aggregate(
                total=Sum('amount')
            )['total'] or Decimal('0.00')

            outstanding_balance = invoice.amount - total_paid

            if validated_data['amount'] > outstanding_balance:
                raise serializers.ValidationError({
                    'amount': (
                        f'Payment exceeds the outstanding balance of '
                        f'{outstanding_balance}.'
                    )
                })

            payment = Payment.objects.create(
                invoice=invoice,
                recorded_by=user,
                **validated_data
            )

            new_total_paid = total_paid + payment.amount

            if new_total_paid >= invoice.amount:
                invoice.status = 'paid'
            elif new_total_paid > 0:
                invoice.status = 'partial'
            else:
                invoice.status = 'unpaid'

            invoice.save(
                update_fields=['status', 'updated_at']
            )

        return payment
