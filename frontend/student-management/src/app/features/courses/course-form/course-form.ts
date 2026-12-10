
import {
  Component,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  Router,
  RouterLink
} from '@angular/router';

import { CourseService } from '../../../core/services/course';

import {
  CourseCreate
} from '../../../core/services/models/course.model';

@Component({
  selector: 'app-course-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './course-form.html',
  styleUrl: './course-form.css'
})
export class CourseForm {

  private fb = inject(FormBuilder);
  private courseService = inject(CourseService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  submitting = false;
  successMessage = '';
  errorMessage = '';

  courseForm = this.fb.group({

    name: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(200)
      ]
    ],

    code: [
      '',
      [
        Validators.required,
        Validators.maxLength(20)
      ]
    ],

    description: [
      '',
      [
        Validators.required,
        Validators.minLength(10)
      ]
    ],

    duration: [
      '',
      [
        Validators.required,
        Validators.maxLength(100)
      ]
    ],

    fee: [
      '',
      [
        Validators.required,
        Validators.min(0)
      ]
    ],

    status: [true]

  });

  // Easy access to form controls
  get f() {
    return this.courseForm.controls;
  }

  // POST: Register a new course
  submitForm(): void {

    this.successMessage = '';
    this.errorMessage = '';

    if (this.courseForm.invalid) {

      this.courseForm.markAllAsTouched();

      return;
    }

    this.submitting = true;

    const formData: CourseCreate = {
      name: this.f.name.value!.trim(),
      code: this.f.code.value!.trim(),
      description: this.f.description.value!.trim(),
      duration: this.f.duration.value!.trim(),
      fee: String(this.f.fee.value),
      status: this.f.status.value ?? true
    };

    this.courseService.createCourse(formData).subscribe({

      next: (response) => {

        console.log('Course registered:', response);

        this.successMessage = 'Course registered successfully!';

        this.submitting = false;

        this.cdr.markForCheck();

        setTimeout(() => {
          this.router.navigate(['/courses']);
        }, 1000);

      },

      error: (error: unknown) => {

        console.error('Course registration error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to register course. Please try again.';

        this.submitting = false;

        this.cdr.markForCheck();

      }

    });

  }

}
