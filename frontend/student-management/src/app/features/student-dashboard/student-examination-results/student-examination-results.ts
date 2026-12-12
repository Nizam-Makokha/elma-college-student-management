
import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { forkJoin } from 'rxjs';

import { ExaminationService } from '../../../core/services/examination';
import {
  Examination,
  ExaminationResult
} from '../../../core/services/models/examination.model';

interface StudentResultRow extends ExaminationResult {
  course_name: string;
  exam_date: string;
  maximum_marks: string | number;
}

@Component({
  selector: 'app-student-examination-results',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './student-examination-results.html',
  styleUrl: './student-examination-results.css'
})
export class StudentExaminationResults implements OnInit {

  private examinationService = inject(ExaminationService);

  results: StudentResultRow[] = [];

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadResults();
  }

  loadResults(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      results: this.examinationService.getResults(),
      examinations: this.examinationService.getExaminations()
    }).subscribe({

      next: ({ results, examinations }) => {

        const examinationMap = new Map<number, Examination>(
          examinations.map(exam => [exam.id, exam])
        );

        this.results = results.flatMap(result => {

          const exam = examinationMap.get(result.examination);

          if (!exam || exam.status !== 'published') {
            return [];
          }

          return [{
            ...result,
            course_name: exam.course_name,
            exam_date: exam.exam_date,
            maximum_marks: exam.maximum_marks
          }];
        });

        this.loading = false;
      },

      error: error => {
        this.errorMessage =
          error.error?.detail ||
          error.error?.message ||
          'Unable to load your examination results. Please try again.';

        this.loading = false;
      }
    });
  }

  get totalResults(): number {
    return this.results.length;
  }

  get averagePercentage(): number {
    if (!this.results.length) {
      return 0;
    }

    const total = this.results.reduce(
      (sum, result) => sum + Number(result.percentage),
      0
    );

    return total / this.results.length;
  }

  getGradeClass(grade: string): string {
    switch (grade?.toLowerCase()) {
      case 'distinction':
        return 'grade-distinction';

      case 'credit':
        return 'grade-credit';

      case 'pass':
        return 'grade-pass';

      case 'fail':
        return 'grade-fail';

      default:
        return '';
    }
  }

  refresh(): void {
    this.loadResults();
  }
}
