
import { Component, inject } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { RouterLink } from '@angular/router';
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

  submitting = false;
  errorMessage = '';
  successMessage = '';

  registrationCredentials: {
    studentName: string;
    username: string;
    temporaryPassword: string;
    mustChangePassword: boolean;
  } | null = null;

  studentForm = this.fb.nonNullable.group({
    name: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],

    admission_number: ['', [
      Validators.required,
      Validators.maxLength(20)
    ]],

    email: ['', [
      Validators.required,
      Validators.email
    ]],

    course: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],

    age: [18, [
      Validators.required,
      Validators.min(1),
      Validators.max(120)
    ]]
  });

  submitForm(): void {

    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.registrationCredentials = null;

    this.studentService.createStudent(
      this.studentForm.getRawValue()
    ).subscribe({

      next: (response) => {

        this.successMessage = response.message;

        this.registrationCredentials = {
          studentName: response.student.name,
          username: response.username,
          temporaryPassword: response.temporary_password,
          mustChangePassword: response.must_change_password
        };

        this.submitting = false;

        this.studentForm.reset({
          name: '',
          admission_number: '',
          email: '',
          course: '',
          age: 18
        });
      },

      error: (error: Error) => {

        this.errorMessage = error.message;
        this.submitting = false;
      }
    });
  }
}
