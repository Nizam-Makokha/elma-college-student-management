
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { FinanceService } from '../../../core/services/finance';
import { Payment } from '../../../core/services/models/finance.model';
import {DatePipe} from '@angular/common';

@Component({
  selector: 'app-payment-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './payment-list.html',
  styleUrl: './payment-list.css'
})
export class PaymentList implements OnInit {

  private financeService = inject(FinanceService);
  private cdr = inject(ChangeDetectorRef);

  payments: Payment[] = [];

  loading = false;

  errorMessage = '';

  ngOnInit(): void {
    this.loadPayments();
  }

  // Load recorded payments
  loadPayments(): void {

    this.loading = true;
    this.errorMessage = '';

    this.financeService.getPayments().subscribe({

      next: (data) => {
        this.payments = data;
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

  // Refresh payment records
  refreshPayments(): void {
    this.loadPayments();
  }

  // Format amounts in Kenyan Shillings
  formatAmount(amount: string): string {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES'
    }).format(Number(amount));
  }

  // Format payment methods
  formatPaymentMethod(method: string): string {

    const methods: Record<string, string> = {
      cash: 'Cash',
      bank: 'Bank Transfer',
      mpesa: 'M-Pesa',
      card: 'Card',
      other: 'Other'
    };

    return methods[method] || method;
  }

}
