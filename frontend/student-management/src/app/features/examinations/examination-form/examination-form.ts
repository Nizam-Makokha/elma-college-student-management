import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { finalize } from 'rxjs/operators';

import { CourseService } from '../../../core/services/course';
import { ExaminationService } from '../../../core/services/examination';

import { Course } from '../../../core/services/models/course.model';
import {
  ExaminationCreate,
  ExaminationType
} from '../../../core/services/models/examination.model';

@Component({
  selector: 'app-examination-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './examination-form.html',
  styleUrl: './examination-form.css'
})
export class ExaminationForm implements OnInit {

  private fb = inject(FormBuilder);
  private courseService = inject(CourseService);
  private examinationService = inject(ExaminationService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  courses: Course[] = [];

  loadingCourses = true;
  submitting = false;

  errorMessage = '';
  successMessage = '';

  examTypes: { value: ExaminationType; label: string }[] = [
    { value: 'cat', label: 'CAT' },
    { value: 'midterm', label: 'Midterm' },
    { value: 'final', label: 'Final Examination' },
    { value: 'practical', label: 'Practical' },
    { value: 'supplementary', label: 'Supplementary' }
  ];

  examinationForm = this.fb.group({
    course: [null as number | null, Validators.required],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    exam_type: ['cat' as ExaminationType, Validators.required],
    exam_date: ['', Validators.required],
    start_time: ['', Validators.required],
    end_time: ['', Validators.required],
    venue: ['', [Validators.required, Validators.maxLength(150)]],
    maximum_marks: [100, [Validators.required, Validators.min(0.01)]],
    pass_marks: [50, [Validators.required, Validators.min(0)]]
  });

  ngOnInit(): void {
    this.loadCourses();
  }

  loadCourses(): void {

    this.loadingCourses = true;

    this.courseService.getCourses()
      .pipe(
        finalize(() => {
          this.loadingCourses = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: (courses) => {
          this.courses = courses.filter(course => course.status);
          this.cdr.markForCheck();
        },

        error: (error) => {
          this.errorMessage =
            error.message || 'Unable to load courses.';

          this.cdr.markForCheck();
        }
      });
  }

  submitForm(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (this.examinationForm.invalid) {
      this.examinationForm.markAllAsTouched();
      return;
    }

    const formValue = this.examinationForm.getRawValue();

    if (
      formValue.course === null ||
      formValue.course === undefined
    ) {
      this.errorMessage = 'Please select a course.';
      return;
    }

    const maximum = Number(formValue.maximum_marks);
    const passing = Number(formValue.pass_marks);

    if (passing > maximum) {
      this.errorMessage =
        'Pass marks cannot exceed maximum marks.';
      return;
    }

    if (
      !formValue.start_time ||
      !formValue.end_time ||
      formValue.end_time <= formValue.start_time
    ) {
      this.errorMessage =
        'End time must be later than start time.';
      return;
    }

    const data: ExaminationCreate = {
      course: formValue.course,
      title: formValue.title!.trim(),
      exam_type: formValue.exam_type!,
      exam_date: formValue.exam_date!,
      start_time: formValue.start_time!,
      end_time: formValue.end_time!,
      venue: formValue.venue!.trim(),
      maximum_marks: maximum,
      pass_marks: passing
    };

    this.submitting = true;

    this.examinationService.createExamination(data)
      .pipe(
        finalize(() => {
          this.submitting = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({

        next: (exam) => {
          this.successMessage =
            'Examination created successfully.';

          this.cdr.markForCheck();

          this.router.navigate([
            '/examinations',
            exam.id
          ]);
        },

        error: (error) => {
          console.error('Examination creation error:', error);

          this.errorMessage =
            error.message || 'Unable to create examination.';

          this.cdr.markForCheck();
        }
      });
  }
}
