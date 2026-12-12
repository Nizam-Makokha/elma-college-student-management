
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ExaminationService } from '../../../core/services/examination';
import {
  Examination,
  ExaminationResult,
  ExaminationStatus,
  ExaminationResultCreate
} from '../../../core/services/models/examination.model';

interface ExaminationResultRow extends ExaminationResult {
  course: number;
  course_name: string;
  exam_status: ExaminationStatus;
  maximum_marks: string | number;
}

@Component({
  selector: 'app-examination-results',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './examination-results.html',
  styleUrl: './examination-results.css'
})
export class ExaminationResults implements OnInit {

  private examinationService = inject(ExaminationService);

  results: ExaminationResultRow[] = [];
  examinations: Examination[] = [];

  loading = false;
  errorMessage = '';
  successMessage = '';

  searchTerm = '';
  selectedCourse = '';
  selectedExamination = '';
  selectedPublication = 'all';

  editingResultId: number | null = null;
  editMarks = '';
  editRemarks = '';

  saving = false;
  deletingId: number | null = null;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      results: this.examinationService.getResults(),
      examinations: this.examinationService.getExaminations()
    }).subscribe({
      next: ({ results, examinations }) => {

        this.examinations = examinations;

        const examinationMap = new Map<number, Examination>(
          examinations.map(exam => [exam.id, exam])
        );

        this.results = results.flatMap(result => {

          const exam = examinationMap.get(result.examination);

          if (!exam) {
            return [];
          }

          return [{
            ...result,
            course: exam.course,
            course_name: exam.course_name,
            exam_status: exam.status,
            maximum_marks: exam.maximum_marks
          }];
        });

        this.loading = false;
      },

      error: error => {
        this.errorMessage =
          error.error?.detail ||
          error.error?.message ||
          'Failed to load examination results.';

        this.loading = false;
      }
    });
  }

  get courseOptions(): { id: number; name: string }[] {
    const courses = new Map<number, string>();

    this.examinations.forEach(exam => {
      courses.set(exam.course, exam.course_name);
    });

    return Array.from(courses.entries()).map(([id, name]) => ({
      id,
      name
    }));
  }

  get filteredResults(): ExaminationResultRow[] {

    const search = this.searchTerm.trim().toLowerCase();

    return this.results.filter(result => {

      const matchesSearch =
        !search ||
        result.student_name.toLowerCase().includes(search) ||
        result.admission_number.toLowerCase().includes(search) ||
        result.examination_title.toLowerCase().includes(search) ||
        result.course_name.toLowerCase().includes(search);

      const matchesCourse =
        !this.selectedCourse ||
        result.course === Number(this.selectedCourse);

      const matchesExamination =
        !this.selectedExamination ||
        result.examination === Number(this.selectedExamination);

      const matchesPublication =
        this.selectedPublication === 'all' ||
        (this.selectedPublication === 'published' &&
          result.exam_status === 'published') ||
        (this.selectedPublication === 'unpublished' &&
          result.exam_status !== 'published');

      return matchesSearch &&
        matchesCourse &&
        matchesExamination &&
        matchesPublication;
    });
  }

  startEditing(result: ExaminationResultRow): void {

    if (!this.canModify(result)) {
      return;
    }

    this.editingResultId = result.id;
    this.editMarks = String(result.marks_obtained);
    this.editRemarks = result.remarks || '';

    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelEditing(): void {
    this.editingResultId = null;
    this.editMarks = '';
    this.editRemarks = '';
  }

  canModify(result: ExaminationResultRow): boolean {
    return result.exam_status !== 'published' &&
           result.exam_status !== 'cancelled';
  }

  saveChanges(result: ExaminationResultRow): void {

    const marks = Number(this.editMarks);
    const maximumMarks = Number(result.maximum_marks);

    if (
      this.editMarks.trim() === '' ||
      !Number.isFinite(marks) ||
      marks < 0 ||
      marks > maximumMarks
    ) {
      this.errorMessage =
        `Marks must be between 0 and ${maximumMarks}.`;
      return;
    }

    const payload: Partial<ExaminationResultCreate> = {
      marks_obtained: marks,
      remarks: this.editRemarks.trim()
    };

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.examinationService.updateResult(result.id, payload).subscribe({

      next: () => {
        this.saving = false;
        this.editingResultId = null;
        this.successMessage = 'Examination result updated successfully.';
        this.loadData();
      },

      error: error => {
        this.saving = false;
        this.errorMessage =
          error.error?.detail ||
          error.error?.message ||
          'Failed to update examination result.';
      }
    });
  }

  deleteResult(result: ExaminationResultRow): void {

    if (!this.canModify(result)) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete the result for ${result.student_name}?`
    );

    if (!confirmed) {
      return;
    }

    this.deletingId = result.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.examinationService.deleteResult(result.id).subscribe({

      next: () => {
        this.deletingId = null;
        this.successMessage = 'Examination result deleted successfully.';
        this.loadData();
      },

      error: error => {
        this.deletingId = null;
        this.errorMessage =
          error.error?.detail ||
          error.error?.message ||
          'Failed to delete examination result.';
      }
    });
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
    this.successMessage = '';
    this.loadData();
  }
}
