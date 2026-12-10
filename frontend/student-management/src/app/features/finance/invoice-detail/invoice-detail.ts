
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FinanceService } from '../../../core/services/finance';

import {
  FeeInvoice,
  Payment
} from '../../../core/services/models/finance.model';


@Component({
  selector: 'app-invoice-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './invoice-detail.html',
  styleUrl: './invoice-detail.css'
})
export class InvoiceDetail implements OnInit {

  private financeService = inject(FinanceService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  invoice: FeeInvoice | null = null;
  payments: Payment[] = [];

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadInvoice();
  }


  // Load invoice and its payment history
  loadInvoice(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || Number.isNaN(id)) {
      this.errorMessage = 'Invalid invoice ID.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.financeService.getInvoice(id).subscribe({

      next: (data) => {

        this.invoice = data;

        this.loadInvoicePayments(id);

      },

      error: (error: Error) => {

        this.errorMessage = error.message;
        this.loading = false;

        this.cdr.detectChanges();

      }

    });

  }


  // Retrieve payments belonging to this invoice
  loadInvoicePayments(invoiceId: number): void {

    this.financeService.getPayments().subscribe({

      next: (data) => {

        this.payments = data.filter(
          payment => payment.invoice === invoiceId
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


  // Refresh invoice information
  refreshInvoice(): void {
    this.loadInvoice();
  }


  // Format monetary amounts
  formatAmount(amount: string): string {

    return Number(amount).toLocaleString('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  }


  // Format payment method for display
  formatPaymentMethod(method: string): string {

    if (method === 'mpesa') {
      return 'M-Pesa';
    }

    return method.charAt(0).toUpperCase() + method.slice(1);

  }

}
