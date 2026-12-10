
from django.contrib import admin
from .models import FeeInvoice, Payment


@admin.register(FeeInvoice)
class FeeInvoiceAdmin(admin.ModelAdmin):

    list_display = (
        'invoice_number',
        'enrollment',
        'amount',
        'issue_date',
        'due_date',
        'status',
    )

    search_fields = (
        'invoice_number',
        'enrollment__student__name',
        'enrollment__student__admission_number',
    )

    list_filter = (
        'status',
        'issue_date',
        'due_date',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )

    # Prevent invoice creation through Django Admin
    def has_add_permission(self, request):
        return False

    # Allow viewing invoices, but prevent editing
    def has_view_permission(self, request, obj=None):
        return request.user.is_active and request.user.is_staff

    def has_change_permission(self, request, obj=None):
        return False

    # Prevent invoice deletion
    def has_delete_permission(self, request, obj=None):
        return False



@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):

    list_display = (
        'invoice',
        'amount',
        'payment_method',
        'transaction_reference',
        'payment_date',
        'recorded_by',
    )

    search_fields = (
        'transaction_reference',
        'invoice__invoice_number',
        'invoice__enrollment__student__name',
    )

    list_filter = (
        'payment_method',
        'payment_date',
    )

    readonly_fields = (
        'created_at',
    )

    # Prevent adding payments through Django Admin
    def has_add_permission(self, request):
        return False

    # Allow viewing payment records
    def has_view_permission(self, request, obj=None):
        return request.user.is_active and request.user.is_staff

    # Prevent editing recorded payments
    def has_change_permission(self, request, obj=None):
        return False

    # Prevent deleting payment records
    def has_delete_permission(self, request, obj=None):
        return False
