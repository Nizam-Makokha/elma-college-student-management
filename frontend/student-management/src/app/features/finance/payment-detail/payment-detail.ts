
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FinanceService } from '../../../core/services/finance';
import { Payment } from '../../../core/services/models/finance.model';


@Component({
  selector: 'app-payment-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './payment-detail.html',
  styleUrl: './payment-detail.css'
})
export class PaymentDetail implements OnInit {

  private financeService = inject(FinanceService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  payment: Payment | null = null;

  loading = false;
  errorMessage = '';

  private paymentId = 0;

  ngOnInit(): void {
    this.paymentId = Number(
      this.route.snapshot.paramMap.get('id')
    );

    if (!this.paymentId || this.paymentId <= 0) {
      this.errorMessage = 'Invalid payment ID.';
      return;
    }

    this.loadPayment();
  }

  loadPayment(): void {

    this.loading = true;
    this.errorMessage = '';

    this.financeService.getPayment(this.paymentId).subscribe({

      next: (data) => {
        this.payment = data;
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

  refreshPayment(): void {
    this.loadPayment();
  }

  formatAmount(amount: string): string {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES'
    }).format(Number(amount));
  }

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

  printReceipt(): void {
    window.print();
  }

}
