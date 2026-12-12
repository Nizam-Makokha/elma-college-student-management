
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { finalize } from 'rxjs/operators';

import { ExaminationService } from '../../../core/services/examination';
import { EnrollmentService } from '../../../core/services/enrollment';
import { AuthService } from '../../../core/services/auth';

import { Examination, ExaminationResult } from '../../../core/services/models/examination.model';
import { Enrollment } from '../../../core/services/models/enrollment.model';
import { AuthUser } from '../../../core/services/models/auth.model';

@Component({
  selector: 'app-examination-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, ReactiveFormsModule],
  templateUrl: './examination-detail.html',
  styleUrl: './examination-detail.css'
})
export class ExaminationDetail implements OnInit {

  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private examinationService = inject(ExaminationService);
  private enrollmentService = inject(EnrollmentService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  examination: Examination | null = null;
  results: ExaminationResult[] = [];
  enrollments: Enrollment[] = [];
  currentUser: AuthUser | null = null;

  loading = true;
  loadingResults = false;
  loadingEnrollments = false;
  submittingResult = false;
  updatingStatus = false;
  publishing = false;

  errorMessage = '';
  resultError = '';
  successMessage = '';

  examinationId = 0;

  resultForm = this.fb.group({
    enrollment: [null as number | null, Validators.required],
    marks_obtained: [0, [
      Validators.required,
      Validators.min(0)
    ]],
    remarks: ['', Validators.maxLength(255)]
  });

  ngOnInit(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || Number.isNaN(id)) {
      this.errorMessage = 'Invalid examination ID.';
      this.loading = false;
      return;
    }

    this.examinationId = id;

    this.authService.getCurrentUser().subscribe({

      next: user => {
        this.currentUser = user;
        this.loadExamination();
        this.loadResults();

        if (this.isAdministrator || this.isStaff) {
          this.loadEnrollments();
        }

        this.cdr.markForCheck();
      },

      error: error => {
        console.error('User loading error:', error);
        this.errorMessage = 'Unable to verify your account.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  get isAdministrator(): boolean {
    return this.currentUser?.role === 'ADMIN';
  }

  get isStaff(): boolean {
    return this.currentUser?.role === 'STAFF';
  }

  get isStudent(): boolean {
    return this.currentUser?.role === 'STUDENT';
  }

  get canManage(): boolean {
    return this.isAdministrator || this.isStaff;
  }

  get canRecordResults(): boolean {
    return this.canManage &&
      !!this.examination &&
      !['published', 'cancelled'].includes(this.examination.status);
  }

  get canSchedule(): boolean {
    return this.canManage &&
      this.examination?.status === 'draft';
  }

  get canComplete(): boolean {
    return this.canManage &&
      this.examination?.status === 'scheduled';
  }

  get canPublish(): boolean {
    return this.isAdministrator &&
      this.examination?.status === 'completed';
  }

  get availableEnrollments(): Enrollment[] {
    if (!this.examination) {
      return [];
    }

    const recordedEnrollmentIds = new Set(
      this.results.map(result => result.enrollment)
    );

    return this.enrollments.filter(enrollment =>
      enrollment.course === this.examination!.course &&
      enrollment.status !== 'cancelled' &&
      !recordedEnrollmentIds.has(enrollment.id)
    );
  }

  loadExamination(): void {

    this.loading = true;
    this.errorMessage = '';

    this.examinationService.getExamination(this.examinationId)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: examination => {
          this.examination = examination;
          this.cdr.markForCheck();
        },

        error: error => {
          console.error('Examination loading error:', error);
          this.errorMessage =
            error.message || 'Unable to load examination.';
          this.cdr.markForCheck();
        }
      });
  }

  loadResults(): void {

    this.loadingResults = true;
    this.resultError = '';

    this.examinationService.getResults()
      .pipe(
        finalize(() => {
          this.loadingResults = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: results => {
          this.results = results.filter(
            result => result.examination === this.examinationId
          );
          this.cdr.markForCheck();
        },

        error: error => {
          console.error('Results loading error:', error);
          this.resultError =
            error.message || 'Unable to load examination results.';
          this.cdr.markForCheck();
        }
      });
  }

  loadEnrollments(): void {

    this.loadingEnrollments = true;

    this.enrollmentService.getEnrollments()
      .pipe(
        finalize(() => {
          this.loadingEnrollments = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: enrollments => {
          this.enrollments = enrollments;
          this.cdr.markForCheck();
        },

        error: error => {
          console.error('Enrollment loading error:', error);
          this.resultError =
            error.message || 'Unable to load student enrollments.';
          this.cdr.markForCheck();
        }
      });
  }

  updateStatus(status: 'scheduled' | 'completed'): void {

    if (!this.examination || this.updatingStatus) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.updatingStatus = true;

    this.examinationService.updateExaminationStatus(
      this.examinationId,
      { status }
    )
      .pipe(
        finalize(() => {
          this.updatingStatus = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: response => {
          this.successMessage = response.message;
          this.loadExamination();
          this.cdr.markForCheck();
        },

        error: error => {
          console.error('Status update error:', error);
          this.errorMessage =
            error.message || 'Unable to update examination status.';
          this.cdr.markForCheck();
        }
      });
  }

  publishResults(): void {

    if (!this.canPublish || this.publishing) {
      return;
    }

    if (!confirm('Are you sure you want to publish these examination results?')) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.publishing = true;

    this.examinationService.publishExamination(this.examinationId)
      .pipe(
        finalize(() => {
          this.publishing = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: response => {
          this.successMessage = response.message;
          this.loadExamination();
          this.loadResults();
          this.cdr.markForCheck();
        },

        error: error => {
          console.error('Publishing error:', error);
          this.errorMessage =
            error.message || 'Unable to publish examination results.';
          this.cdr.markForCheck();
        }
      });
  }

  recordResult(): void {

    if (!this.canRecordResults) {
      return;
    }

    this.resultError = '';
    this.successMessage = '';

    if (this.resultForm.invalid) {
      this.resultForm.markAllAsTouched();
      return;
    }

    const value = this.resultForm.getRawValue();

    if (value.enrollment === null || !this.examination) {
      this.resultError = 'Please select a student.';
      return;
    }

    const marks = Number(value.marks_obtained);

    if (
      marks < 0 ||
      marks > Number(this.examination.maximum_marks)
    ) {
      this.resultError =
        `Marks must be between 0 and ${this.examination.maximum_marks}.`;
      return;
    }

    this.submittingResult = true;

    this.examinationService.recordResult({
      examination: this.examinationId,
      enrollment: value.enrollment,
      marks_obtained: marks,
      remarks: value.remarks || ''
    })
      .pipe(
        finalize(() => {
          this.submittingResult = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: () => {
          this.successMessage = 'Examination result recorded successfully.';
          this.resultForm.reset({
            enrollment: null,
            marks_obtained: 0,
            remarks: ''
          });

          this.loadResults();
          this.cdr.markForCheck();
        },

        error: error => {
          console.error('Result recording error:', error);
          this.resultError =
            error.message || 'Unable to record examination result.';
          this.cdr.markForCheck();
        }
      });
  }

  getStatusClass(status: string): string {

    switch (status) {
      case 'scheduled':
        return 'status-scheduled';
      case 'completed':
        return 'status-completed';
      case 'published':
        return 'status-published';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return 'status-draft';
    }
  }

  getExamTypeLabel(type: string): string {

    const labels: Record<string, string> = {
      cat: 'CAT',
      midterm: 'Midterm',
      final: 'Final Examination',
      practical: 'Practical',
      supplementary: 'Supplementary'
    };

    return labels[type] || type;
  }
}
