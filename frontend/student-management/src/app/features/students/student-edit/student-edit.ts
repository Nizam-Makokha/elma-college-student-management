
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';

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

import { StudentService } from '../../../core/services/student';

import {
  Student,
  StudentCreate
} from '../../../core/services/models/student.model';

@Component({
  selector: 'app-student-edit',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './student-edit.html',
  styleUrl: './student-edit.css'
})
export class StudentEdit implements OnInit {

  private fb = inject(FormBuilder);
  private studentService = inject(StudentService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  studentId!: number;

  loading = true;
  submitting = false;

  errorMessage = '';
  successMessage = '';

  studentForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    admission_number: ['', [Validators.required, Validators.maxLength(20)]],
    email: ['', [Validators.required, Validators.email]],
    course: ['', [Validators.required, Validators.maxLength(100)]],
    age: [18, [Validators.required, Validators.min(1), Validators.max(120)]]
  });

  ngOnInit(): void {

    this.studentId = Number(
      this.route.snapshot.paramMap.get('id')
    );

    if (!Number.isInteger(this.studentId) || this.studentId <= 0) {
      this.errorMessage = 'Invalid student ID.';
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loadStudent();
  }

  // GET: Retrieve existing student information
  loadStudent(): void {

    this.studentService.getStudent(this.studentId).subscribe({

      next: (student: Student) => {

        console.log('Student loaded for editing:', student);

        this.studentForm.patchValue({
          name: student.name,
          admission_number: student.admission_number,
          email: student.email,
          course: student.course,
          age: student.age
        });

        this.loading = false;
        this.cdr.markForCheck();

      },

      error: (error: unknown) => {

        console.error('Error loading student:', error);

        this.errorMessage = 'Unable to load student information.';
        this.loading = false;
        this.cdr.markForCheck();

      }

    });
  }

  // PUT: Update the complete student record
  submitForm(): void {

    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      this.cdr.markForCheck();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.markForCheck();

    this.studentService.updateStudent(
      this.studentId,
      this.studentForm.getRawValue()
    ).subscribe({

      next: (response: Student) => {

        console.log('Student updated using PUT:', response);

        this.successMessage =
          `${response.name} updated successfully!`;

        this.submitting = false;
        this.cdr.markForCheck();

        setTimeout(() => {
          this.router.navigate(['/students', this.studentId]);
        }, 1000);

      },

      error: (error: unknown) => {

        console.error('PUT update error:', error);

        this.errorMessage =
          error instanceof Error
            ? error.message
            : 'Unable to update student.';

        this.submitting = false;
        this.cdr.markForCheck();

      }

    });
  }

  // PATCH: Update only modified student fields
  patchForm(): void {

    if (this.studentForm.pristine) {
      this.errorMessage =
        'No changes detected. Please modify a field first.';
      this.successMessage = '';
      this.cdr.markForCheck();
      return;
    }

    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      this.cdr.markForCheck();
      return;
    }

    const changes: Partial<StudentCreate> = {};

    if (this.studentForm.controls.name.dirty) {
      changes.name = this.studentForm.controls.name.value;
    }

    if (this.studentForm.controls.admission_number.dirty) {
      changes.admission_number =
        this.studentForm.controls.admission_number.value;
    }

    if (this.studentForm.controls.email.dirty) {
      changes.email = this.studentForm.controls.email.value;
    }

    if (this.studentForm.controls.course.dirty) {
      changes.course = this.studentForm.controls.course.value;
    }

    if (this.studentForm.controls.age.dirty) {
      changes.age = this.studentForm.controls.age.value;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.markForCheck();

    this.studentService.patchStudent(
      this.studentId,
      changes
    ).subscribe({

      next: (response: Student) => {

        console.log('Student partially updated using PATCH:', response);

        this.successMessage =
          `${response.name} updated successfully using PATCH!`;

        this.submitting = false;
        this.cdr.markForCheck();

        setTimeout(() => {
          this.router.navigate(['/students', this.studentId]);
        }, 1000);

      },

      error: (error: unknown) => {

        console.error('PATCH update error:', error);

        this.errorMessage =
          error instanceof Error
            ? error.message
            : 'Unable to partially update student.';

        this.submitting = false;
        this.cdr.markForCheck();

      }

    });
  }

}
