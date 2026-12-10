
import {
  Component,
  ChangeDetectorRef,
  OnInit,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import { CourseService } from '../../../core/services/course';

import {
  Course,
  CourseCreate,
  CourseUpdate
} from '../../../core/services/models/course.model';

@Component({
  selector: 'app-course-edit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './course-edit.html',
  styleUrl: './course-edit.css'
})
export class CourseEdit implements OnInit {

  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private courseService = inject(CourseService);
  private cdr = inject(ChangeDetectorRef);

  course: Course | null = null;

  courseId = 0;

  loading = true;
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

  get f() {
    return this.courseForm.controls;
  }

  ngOnInit(): void {

    const id = Number(
      this.route.snapshot.paramMap.get('id')
    );

    if (!Number.isInteger(id) || id <= 0) {

      this.errorMessage = 'Invalid course ID.';
      this.loading = false;
      this.cdr.markForCheck();

      return;
    }

    this.courseId = id;

    this.loadCourse(id);
  }

  // GET: Load existing course information
  loadCourse(id: number): void {

    this.courseService.getCourse(id).subscribe({

      next: (data: Course) => {

        this.course = data;

        this.courseForm.patchValue({

          name: data.name,
          code: data.code,
          description: data.description,
          duration: data.duration,
          fee: String(data.fee),
          status: data.status

        });

        this.loading = false;
        this.cdr.markForCheck();

      },

      error: (error: unknown) => {

        console.error('Course loading error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to load course.';

        this.loading = false;
        this.cdr.markForCheck();

      }

    });

  }

  // Prepare form data
private getFormData(): CourseCreate {

  return {
    name: (this.f.name.value ?? '').trim(),
    code: (this.f.code.value ?? '').trim(),
    description: (this.f.description.value ?? '').trim(),
    duration: (this.f.duration.value ?? '').trim(),
    fee: String(this.f.fee.value ?? ''),
    status: this.f.status.value ?? true
  };

}

  // PUT: Update the entire course
  updateWithPUT(): void {

    this.successMessage = '';
    this.errorMessage = '';

    if (!this.course || this.submitting) {
      return;
    }

    if (this.courseForm.invalid) {

      this.courseForm.markAllAsTouched();
      return;

    }

    const formData = this.getFormData();

    this.submitting = true;

    this.courseService.updateCourse(
      this.courseId,
      formData
    ).subscribe({

      next: (response: Course) => {

        this.course = response;

        this.successMessage =
          'Course updated successfully using PUT!';

        this.submitting = false;

        this.cdr.markForCheck();

        setTimeout(() => {
          this.router.navigate([
            '/courses',
            this.courseId
          ]);
        }, 1000);

      },

      error: (error: unknown) => {

        console.error('PUT update error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to update course.';

        this.submitting = false;
        this.cdr.markForCheck();

      }

    });

  }

  // PATCH: Update only changed fields
  updateWithPATCH(): void {

    this.successMessage = '';
    this.errorMessage = '';

    if (!this.course || this.submitting) {
      return;
    }

    if (this.courseForm.invalid) {

      this.courseForm.markAllAsTouched();
      return;

    }

    const formData = this.getFormData();

    const changes: CourseUpdate = {};

    if (formData.name !== this.course.name) {
      changes.name = formData.name;
    }

    if (formData.code !== this.course.code) {
      changes.code = formData.code;
    }

    if (formData.description !== this.course.description) {
      changes.description = formData.description;
    }

    if (formData.duration !== this.course.duration) {
      changes.duration = formData.duration;
    }

    if (formData.fee !== String(this.course.fee)) {
      changes.fee = formData.fee;
    }

    if (formData.status !== this.course.status) {
      changes.status = formData.status;
    }

    if (Object.keys(changes).length === 0) {

      this.errorMessage = 'No changes detected.';
      return;

    }

    this.submitting = true;

    this.courseService.patchCourse(
      this.courseId,
      changes
    ).subscribe({

      next: (response: Course) => {

        this.course = response;

        this.successMessage =
          'Course updated successfully using PATCH!';

        this.submitting = false;

        this.cdr.markForCheck();

        setTimeout(() => {
          this.router.navigate([
            '/courses',
            this.courseId
          ]);
        }, 1000);

      },

      error: (error: unknown) => {

        console.error('PATCH update error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to partially update course.';

        this.submitting = false;
        this.cdr.markForCheck();

      }

    });

  }

}
