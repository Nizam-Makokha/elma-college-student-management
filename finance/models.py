
from django.db import models
from django.core.validators import MinValueValidator
from django.utils import timezone
from students.models import Enrollment
from decimal import Decimal


class FeeInvoice(models.Model):

    STATUS_CHOICES = [
        ('unpaid', 'Unpaid'),
        ('partial', 'Partially Paid'),
        ('paid', 'Paid'),
        ('cancelled', 'Cancelled'),
    ]

    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.PROTECT,
        related_name='invoices'
    )

    invoice_number = models.CharField(
        max_length=30,
        unique=True
    )

    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))]
    )

    description = models.CharField(
        max_length=255,
        blank=True
    )

    issue_date = models.DateField(
        default=timezone.localdate
    )

    due_date = models.DateField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='unpaid'
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return self.invoice_number

    @property
    def total_paid(self):
        return self.payments.aggregate(
            total=models.Sum('amount')
        )['total'] or 0

    @property
    def balance(self):
        return self.amount - self.total_paid

    @property
    def payment_status(self):
        if self.status == 'cancelled':
            return 'cancelled'

        if self.balance <= 0:
            return 'paid'

        if self.total_paid > 0:
            return 'partial'

        return 'unpaid'

    class Meta:
        ordering = ['-created_at']


class Payment(models.Model):

    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('bank', 'Bank Transfer'),
        ('mpesa', 'M-Pesa'),
        ('card', 'Card'),
        ('other', 'Other'),
    ]

    invoice = models.ForeignKey(
        FeeInvoice,
        on_delete=models.PROTECT,
        related_name='payments'
    )

    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))]
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHOD_CHOICES
    )

    transaction_reference = models.CharField(
        max_length=100,
        unique=True
    )

    payment_date = models.DateTimeField(
        default=timezone.now
    )

    recorded_by = models.ForeignKey(
        'auth.User',
        on_delete=models.PROTECT,
        related_name='recorded_payments'
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.invoice.invoice_number} - {self.amount}"

    class Meta:
        ordering = ['-payment_date']
