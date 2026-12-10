
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { FinanceService } from '../../../core/services/finance';

import {
  FeeInvoice,
  CreatePayment,
  PaymentMethod
} from '../../../core/services/models/finance.model';


@Component({
  selector: 'app-payment-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './payment-form.html',
  styleUrl: './payment-form.css'
})
export class PaymentForm implements OnInit {

  private financeService = inject(FinanceService);

  private router = inject(Router);

  private cdr = inject(ChangeDetectorRef);


  invoices: FeeInvoice[] = [];

  selectedInvoice: FeeInvoice | null = null;

  selectedInvoiceId: number | null = null;


  amount = '';

  paymentMethod: PaymentMethod = 'mpesa';

  transactionReference = '';

  paymentDate = this.getTodayDate();
  paymentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit',second: '2-digit', hour12: true });


  loading = false;

  submitting = false;

  errorMessage = '';

  successMessage = '';


  ngOnInit(): void {
    this.loadInvoices();
  }


  // Get today's date in local YYYY-MM-DD format
  private getTodayDate(): string {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, '0');

    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }


  // Load invoices with outstanding balances
  loadInvoices(): void {

    this.loading = true;

    this.errorMessage = '';

    this.financeService.getInvoices().subscribe({

      next: (data) => {

        this.invoices = data.filter(invoice =>
          invoice.status !== 'cancelled' &&
          Number(invoice.balance) > 0
        );

        this.loading = false;

        this.cdr.detectChanges();

      },

      error: (error: Error) => {

        this.errorMessage = error.message;

        this.loading = false;

        this.cdr.detectChanges();

      }

    });

  }


  // Handle invoice selection
  onInvoiceChange(): void {

    this.selectedInvoice = this.invoices.find(
      invoice => invoice.id === Number(this.selectedInvoiceId)
    ) || null;

    this.amount = '';

  }


  // Format amounts in Kenyan Shillings
  formatAmount(amount: string): string {

    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES'
    }).format(Number(amount));

  }


  // Validate payment amount
  get amountError(): string {

    const paymentAmount = Number(this.amount);

    if (!this.amount || paymentAmount <= 0) {
      return 'Enter a payment amount greater than zero.';
    }

    if (!Number.isFinite(paymentAmount)) {
      return 'Enter a valid payment amount.';
    }

    if (
      this.selectedInvoice &&
      paymentAmount > Number(this.selectedInvoice.balance)
    ) {
      return 'Payment cannot exceed the outstanding invoice balance.';
    }

    return '';

  }


  // Record payment
  submitPayment(): void {

    this.errorMessage = '';

    this.successMessage = '';

    if (!this.selectedInvoice) {
      this.errorMessage = 'Please select an invoice.';
      return;
    }

    if (this.amountError) {
      this.errorMessage = this.amountError;
      return;
    }

    if (!this.transactionReference.trim()) {
      this.errorMessage = 'Transaction reference is required.';
      return;
    }

    if (!this.paymentDate) {
      this.errorMessage = 'Payment date is required.';
      return;
    }


    const payment: CreatePayment = {

      invoice: this.selectedInvoice.id,

      amount: this.amount,

      payment_method: this.paymentMethod,

      transaction_reference: this.transactionReference.trim(),

      payment_date: this.paymentDate

    };


    this.submitting = true;


    this.financeService.recordPayment(payment).subscribe({

      next: () => {

        this.submitting = false;

        this.successMessage = 'Payment recorded successfully.';

        this.cdr.detectChanges();

        this.router.navigate(['/finance/payments']);

      },

      error: (error: Error) => {

        this.submitting = false;

        this.errorMessage = error.message;

        this.cdr.detectChanges();

      }

    });

  }

}
