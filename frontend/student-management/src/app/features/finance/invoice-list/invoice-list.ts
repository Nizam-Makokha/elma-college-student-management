
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { FinanceService } from '../../../core/services/finance';
import { FeeInvoice } from '../../../core/services/models/finance.model';


@Component({
  selector: 'app-invoice-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './invoice-list.html',
  styleUrl: './invoice-list.css'
})
export class InvoiceList implements OnInit {

  private financeService = inject(FinanceService);
  private cdr = inject(ChangeDetectorRef);

  invoices: FeeInvoice[] = [];

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadInvoices();
  }


  // Load invoices from Django API
  loadInvoices(): void {

    this.loading = true;
    this.errorMessage = '';

    this.financeService.getInvoices().subscribe({

      next: (data) => {

        this.invoices = data;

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


  // Refresh invoice list
  refreshInvoices(): void {
    this.loadInvoices();
  }


  // Format invoice status for display
  getStatusClass(status: string): string {

    switch (status) {

      case 'paid':
        return 'status-paid';

      case 'partial':
        return 'status-partial';

      case 'cancelled':
        return 'status-cancelled';

      default:
        return 'status-unpaid';

    }

  }


  // Format currency
  formatAmount(amount: string): string {

    return Number(amount).toLocaleString('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  }

}
