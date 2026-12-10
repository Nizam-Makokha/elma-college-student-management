
from django.urls import path

from .views import (
    FeeInvoiceListCreateView,
    FeeInvoiceDetailView,
    FeeInvoiceCancelView,
    PaymentListCreateView,
    PaymentDetailView,
)


urlpatterns = [

    # Fee invoices
    path(
        'invoices/',
        FeeInvoiceListCreateView.as_view(),
        name='invoice-list-create'
    ),

    path(
        'invoices/<int:pk>/',
        FeeInvoiceDetailView.as_view(),
        name='invoice-detail'
    ),

    path(
        'invoices/<int:pk>/cancel/',
        FeeInvoiceCancelView.as_view(),
        name='invoice-cancel'
    ),

    # Payments
    path(
        'payments/',
        PaymentListCreateView.as_view(),
        name='payment-list-create'
    ),
    
    path(
        'payments/<int:pk>/',
        PaymentDetailView.as_view(),
        name='payment-detail'
    ),

]
