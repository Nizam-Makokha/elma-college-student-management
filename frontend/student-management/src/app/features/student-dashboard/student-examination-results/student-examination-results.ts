
import {
  CommonModule,
  DatePipe
} from '@angular/common';

import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import {
  forkJoin
} from 'rxjs';

import {
  finalize,
  map
} from 'rxjs/operators';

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
  private cdr = inject(ChangeDetectorRef);

  results: StudentResultRow[] = [];

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadResults();
  }


  loadResults(): void {

    this.loading = true;
    this.errorMessage = '';
    this.results = [];

    forkJoin({

      results: this.examinationService.getResults(),

      examinations: this.examinationService.getExaminations()

    }).pipe(

      map(({ results, examinations }) => {

        const resultList =
          this.extractArray<ExaminationResult>(results);

        const examinationList =
          this.extractArray<Examination>(examinations);

        const examinationMap = new Map<number, Examination>(
          examinationList.map(exam => [exam.id, exam])
        );

        return resultList.flatMap(result => {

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

      }),

      finalize(() => {

        this.loading = false;
        this.cdr.detectChanges();

      })

    ).subscribe({

      next: results => {

        this.results = results;
        this.cdr.detectChanges();

      },

      error: error => {

        console.error(
          'Student examination results error:',
          error
        );

        this.errorMessage =
          error.message ||
          'Unable to load your examination results. Please try again.';

        this.cdr.detectChanges();

      }

    });

  }


  private extractArray<T>(response: unknown): T[] {

    if (Array.isArray(response)) {
      return response as T[];
    }

    if (
      response &&
      typeof response === 'object' &&
      'results' in response &&
      Array.isArray((response as { results: unknown }).results)
    ) {
      return (response as { results: T[] }).results;
    }

    return [];

  }


  get totalResults(): number {
    return this.results.length;
  }


  get averagePercentage(): number {

    if (!this.results.length) {
      return 0;
    }

    const total = this.results.reduce(
      (sum, result) => sum + Number(result.percentage || 0),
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
