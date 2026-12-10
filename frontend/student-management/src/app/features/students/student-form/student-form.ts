import { Component, inject } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';
import { StudentService } from '../../../core/services/student';

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './student-form.html',
  styleUrl: './student-form.css'
})
export class StudentForm {

  private fb = inject(FormBuilder);
  private studentService = inject(StudentService);
  private router = inject(Router);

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

  submitForm(): void {

    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    this.studentService.createStudent(this.studentForm.getRawValue())
      .subscribe({

        next: (response) => {
          this.successMessage =
            `Student ${response.name} registered successfully!`;

          this.submitting = false;

          setTimeout(() => {
            this.router.navigate(['/students']);
          }, 1000);
        },

        error: (error) => {
          this.errorMessage = error.message;
          this.submitting = false;
        }

      });
  }
}
