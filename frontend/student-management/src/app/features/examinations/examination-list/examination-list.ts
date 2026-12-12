

import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';

import { ExaminationService } from '../../../core/services/examination';

import {
  Examination
} from '../../../core/services/models/examination.model';

@Component({
  selector: 'app-examination-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink],
  templateUrl: './examination-list.html',
  styleUrl: './examination-list.css'
})
export class ExaminationList implements OnInit {

  private examinationService = inject(ExaminationService);
  private cdr = inject(ChangeDetectorRef);

  examinations: Examination[] = [];

  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadExaminations();
  }

  loadExaminations(): void {

    this.loading = true;
    this.errorMessage = '';

    this.examinationService.getExaminations()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: (data) => {
          this.examinations = data;
          this.cdr.markForCheck();
        },

        error: (error) => {
          console.error('Examination loading error:', error);

          this.errorMessage =
            error.message || 'Unable to load examinations.';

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
