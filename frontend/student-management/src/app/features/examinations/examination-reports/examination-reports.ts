
import { CommonModule } from '@angular/common';
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import {
  forkJoin,
  finalize,
  timeout
} from 'rxjs';

import { ExaminationService } from '../../../core/services/examination';

import {
  Examination,
  ExaminationResult
} from '../../../core/services/models/examination.model';

interface ReportResult extends ExaminationResult {
  course: number;
  course_name: string;
  exam_status: string;
  maximum_marks: string | number;
}

interface CoursePerformance {
  courseId: number;
  courseName: string;
  resultCount: number;
  averagePercentage: number;
  passRate: number;
}

interface ExaminationPerformance {
  examinationId: number;
  title: string;
  courseName: string;
  status: string;
  resultCount: number;
  averagePercentage: number;
  passRate: number;
}

@Component({
  selector: 'app-examination-reports',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './examination-reports.html',
  styleUrl: './examination-reports.css'
})
export class ExaminationReports implements OnInit {

  private examinationService = inject(ExaminationService);
  private cdr = inject(ChangeDetectorRef);

  examinations: Examination[] = [];
  results: ReportResult[] = [];

  loading = false;
  errorMessage = '';

  selectedCourse = '';
  selectedExamination = '';

  ngOnInit(): void {
    this.loadReports();
  }

  // =====================================================
  // NORMALISE API RESPONSES
  // =====================================================

  private extractArray<T>(
    response: unknown,
    label: string
  ): T[] {

    if (Array.isArray(response)) {
      return response as T[];
    }

    if (
      response !== null &&
      typeof response === 'object' &&
      'results' in response
    ) {
      const data = (response as {
        results: unknown;
      }).results;

      if (Array.isArray(data)) {
        return data as T[];
      }
    }

    throw new Error(
      `Unexpected ${label} response format.`
    );
  }

  // =====================================================
  // LOAD REPORTS
  // =====================================================

  loadReports(): void {

    this.loading = true;
    this.errorMessage = '';

    this.examinations = [];
    this.results = [];

    this.cdr.detectChanges();

    forkJoin({
      examinations: this.examinationService.getExaminations(),
      results: this.examinationService.getResults()
    })
    .pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: ({ examinations, results }) => {

        try {

          const examinationList =
            this.extractArray<Examination>(
              examinations,
              'Examinations'
            );

          const resultList =
            this.extractArray<ExaminationResult>(
              results,
              'Results'
            );

          this.examinations = examinationList;

          const examinationMap =
            new Map<number, Examination>();

          examinationList.forEach(exam => {
            examinationMap.set(Number(exam.id), exam);
          });

          this.results = resultList.flatMap(result => {

            const exam = examinationMap.get(
              Number(result.examination)
            );

            if (!exam) {
              return [];
            }

            return [{
              ...result,
              course: Number(exam.course),
              course_name: exam.course_name,
              exam_status: exam.status,
              maximum_marks: exam.maximum_marks
            }];

          });

          console.log(
            'Examinations loaded:',
            this.examinations
          );

          console.log(
            'Examination results loaded:',
            this.results
          );

        } catch (error) {

          console.error(
            'Report processing error:',
            error
          );

          this.errorMessage = error instanceof Error
            ? error.message
            : 'Unable to process examination reports.';

          this.examinations = [];
          this.results = [];

        }

        this.cdr.detectChanges();
      },

      error: error => {

        console.error(
          'Examination reports loading error:',
          error
        );

        this.errorMessage =
          error.message ||
          'Unable to load examination reports. Please try again.';

        this.cdr.detectChanges();
      }

    });
  }

  // =====================================================
  // FILTERED RESULTS
  // =====================================================

  get filteredResults(): ReportResult[] {

    return this.results.filter(result => {

      const matchesCourse =
        !this.selectedCourse ||
        result.course === Number(this.selectedCourse);

      const matchesExamination =
        !this.selectedExamination ||
        result.examination === Number(this.selectedExamination);

      return matchesCourse && matchesExamination;
    });
  }

  // =====================================================
  // SUMMARY STATISTICS
  // =====================================================

  get totalResults(): number {
    return this.filteredResults.length;
  }

  get averagePercentage(): number {

    if (!this.totalResults) {
      return 0;
    }

    const total = this.filteredResults.reduce(
      (sum, result) => sum + Number(result.percentage),
      0
    );

    return total / this.totalResults;
  }

  get passCount(): number {
    return this.filteredResults.filter(
      result => result.grade?.toLowerCase() !== 'fail'
    ).length;
  }

  get failCount(): number {
    return this.filteredResults.filter(
      result => result.grade?.toLowerCase() === 'fail'
    ).length;
  }

  get passRate(): number {
    return this.totalResults
      ? (this.passCount / this.totalResults) * 100
      : 0;
  }

  get failureRate(): number {
    return this.totalResults
      ? (this.failCount / this.totalResults) * 100
      : 0;
  }

  // =====================================================
  // GRADE DISTRIBUTION
  // =====================================================

  getGradeCount(grade: string): number {
    return this.filteredResults.filter(
      result =>
        result.grade?.toLowerCase() === grade.toLowerCase()
    ).length;
  }

  getGradeRate(grade: string): number {
    return this.totalResults
      ? (this.getGradeCount(grade) / this.totalResults) * 100
      : 0;
  }

  // =====================================================
  // COURSE PERFORMANCE
  // =====================================================

  get coursePerformance(): CoursePerformance[] {

    const groups = new Map<number, ReportResult[]>();

    this.filteredResults.forEach(result => {

      const current = groups.get(result.course) || [];

      current.push(result);

      groups.set(result.course, current);
    });

    return Array.from(groups.entries())

      .map(([courseId, records]) => {

        const average = records.reduce(
          (sum, result) =>
            sum + Number(result.percentage),
          0
        ) / records.length;

        const passed = records.filter(
          result => result.grade?.toLowerCase() !== 'fail'
        ).length;

        return {
          courseId,
          courseName: records[0].course_name,
          resultCount: records.length,
          averagePercentage: average,
          passRate: (passed / records.length) * 100
        };

      })

      .sort(
        (a, b) =>
          b.averagePercentage - a.averagePercentage
      );
  }

  // =====================================================
  // EXAMINATION PERFORMANCE
  // =====================================================

  get examinationPerformance(): ExaminationPerformance[] {

    const groups = new Map<number, ReportResult[]>();

    this.filteredResults.forEach(result => {

      const current =
        groups.get(result.examination) || [];

      current.push(result);

      groups.set(result.examination, current);
    });

    return Array.from(groups.entries())

      .map(([examinationId, records]) => {

        const exam = this.examinations.find(
          item => Number(item.id) === Number(examinationId)
        );

        const average = records.reduce(
          (sum, result) =>
            sum + Number(result.percentage),
          0
        ) / records.length;

        const passed = records.filter(
          result => result.grade?.toLowerCase() !== 'fail'
        ).length;

        return {
          examinationId,
          title: exam?.title || records[0].examination_title,
          courseName: records[0].course_name,
          status: records[0].exam_status,
          resultCount: records.length,
          averagePercentage: average,
          passRate: (passed / records.length) * 100
        };

      })

      .sort(
        (a, b) =>
          b.averagePercentage - a.averagePercentage
      );
  }

  // =====================================================
  // COURSE FILTER OPTIONS
  // =====================================================

  get courseOptions(): { id: number; name: string }[] {

    const courses = new Map<number, string>();

    this.examinations.forEach(exam => {

      courses.set(
        Number(exam.course),
        exam.course_name
      );

    });

    return Array.from(courses.entries()).map(
      ([id, name]) => ({
        id,
        name
      })
    );
  }

  // =====================================================
  // GRADE CSS CLASSES
  // =====================================================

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

  // =====================================================
  // REFRESH REPORTS
  // =====================================================

  refresh(): void {

    this.selectedCourse = '';
    this.selectedExamination = '';

    this.loadReports();
  }
}
