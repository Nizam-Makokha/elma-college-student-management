
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import { EnrollmentService } from '../../../core/services/enrollment';

import { FinanceService } from '../../../core/services/finance';

import { Enrollment } from '../../../core/services/models/enrollment.model';

import { CreateInvoice } from '../../../core/services/models/finance.model';


@Component({
  selector: 'app-invoice-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './invoice-form.html',
  styleUrl: './invoice-form.css'
})
export class InvoiceForm implements OnInit {

  private fb = inject(FormBuilder);

  private enrollmentService = inject(EnrollmentService);

  private financeService = inject(FinanceService);

  private router = inject(Router);

  private cdr = inject(ChangeDetectorRef);


  enrollments: Enrollment[] = [];

  loadingEnrollments = false;

  submitting = false;

  errorMessage = '';

  successMessage = '';


  invoiceForm = this.fb.group({

    enrollment: ['', Validators.required],

    amount: [
      '',
      [
        Validators.required,
        Validators.min(0.01)
      ]
    ],

    description: [
      '',
      Validators.required
    ],

    issue_date: [
      new Date().toISOString().split('T')[0],
      Validators.required
    ],

    due_date: [
      '',
      Validators.required
    ]

  });


  ngOnInit(): void {

    this.loadActiveEnrollments();

  }


  // Load active student enrollments

  loadActiveEnrollments(): void {

    this.loadingEnrollments = true;

    this.errorMessage = '';

    this.enrollmentService.getEnrollments().subscribe({

      next: (data) => {

        this.enrollments = data.filter(
          enrollment => enrollment.status === 'active'
        );

        this.loadingEnrollments = false;

        this.cdr.detectChanges();

      },

      error: (error: Error) => {

        this.errorMessage = error.message;

        this.loadingEnrollments = false;

        this.cdr.detectChanges();

      }

    });

  }


  // Submit invoice to backend

  submitInvoice(): void {

    if (this.invoiceForm.invalid) {

      this.invoiceForm.markAllAsTouched();

      return;

    }

    const formValue = this.invoiceForm.getRawValue();

    if (!formValue.enrollment || !formValue.amount ||
        !formValue.description || !formValue.issue_date ||
        !formValue.due_date) {

      this.errorMessage = 'Please complete all required fields.';

      return;

    }

    if (formValue.due_date < formValue.issue_date) {

      this.errorMessage = 'The due date cannot be earlier than the issue date.';

      return;

    }

    const invoiceData: CreateInvoice = {

      enrollment: Number(formValue.enrollment),

      amount: formValue.amount,

      description: formValue.description.trim(),

      issue_date: formValue.issue_date,

      due_date: formValue.due_date

    };

    this.submitting = true;

    this.errorMessage = '';

    this.successMessage = '';


    this.financeService.createInvoice(invoiceData).subscribe({

      next: () => {

        this.submitting = false;

        this.successMessage = 'Invoice created successfully.';

        this.cdr.detectChanges();

        this.router.navigate(['/finance/invoices']);

      },

      error: (error: Error) => {

        this.errorMessage = error.message;

        this.submitting = false;

        this.cdr.detectChanges();

      }

    });

  }


  // Check whether a field has validation errors

  hasError(field: string, error: string): boolean {

    const control = this.invoiceForm.get(field);

    return !!control &&
      control.hasError(error) &&
      (control.touched || control.dirty);

  }

}
