
import { Component, OnInit, inject,ChangeDetectorRef } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { RouterLink } from '@angular/router';

import { StudentService } from '../../../core/services/student';
import { CourseService } from '../../../core/services/course';
import { EnrollmentService } from '../../../core/services/enrollment';

import { Student } from '../../../core/services/models/student.model';
import { Course } from '../../../core/services/models/course.model';

import {
  EnrollmentCreate,
  EnrollmentStatus
} from '../../../core/services/models/enrollment.model';



@Component({
  selector: 'app-enrollment-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './enrollment-form.html',
  styleUrl: './enrollment-form.css'
})
export class EnrollmentForm implements OnInit {

  private fb = inject(FormBuilder);

  private studentService = inject(StudentService);
  private courseService = inject(CourseService);
  private enrollmentService = inject(EnrollmentService);
  private cdr = inject(ChangeDetectorRef);

  students: Student[] = [];
  courses: Course[] = [];

 studentsLoaded = false;
coursesLoaded = false;

dataErrorMessage = '';

get loadingData(): boolean {
  return !this.studentsLoaded || !this.coursesLoaded;
}
  submitting = false;

  errorMessage = '';
  successMessage = '';

  enrollmentForm = this.fb.group({
    student: [null as number | null, Validators.required],
    course: [null as number | null, Validators.required],
    status: ['active' as EnrollmentStatus, Validators.required]
  });

  ngOnInit(): void {
    this.loadStudents();
    this.loadCourses();
  }

  // Retrieve registered students
loadStudents(): void {
  this.studentService.getStudents().subscribe({

    next: (data) => {
      console.log('Students received:', data);

      this.students = data;
      this.studentsLoaded = true;

      this.cdr.detectChanges();
    },

    error: (error) => {
      console.error('Students loading error:', error);

      this.dataErrorMessage = 'Unable to load students.';
      this.studentsLoaded = true;

      this.cdr.detectChanges();
    }

  });
}

  // Retrieve available courses
 loadCourses(): void {
  this.courseService.getCourses().subscribe({

    next: (data) => {
      console.log('Courses received:', data);

      this.courses = data.filter(course => course.status === true);
      this.coursesLoaded = true;

      this.cdr.detectChanges();
    },

    error: (error) => {
      console.error('Courses loading error:', error);

      this.dataErrorMessage = 'Unable to load courses.';
      this.coursesLoaded = true;

      this.cdr.detectChanges();
    }

  });
}

  // Submit enrollment to Django
  submitForm(): void {

    if (this.enrollmentForm.invalid) {
      this.enrollmentForm.markAllAsTouched();
      return;
    }

    const formValue = this.enrollmentForm.getRawValue();

    if (formValue.student === null || formValue.course === null) {
      return;
    }

    const enrollmentData: EnrollmentCreate = {
      student: formValue.student,
      course: formValue.course,
      status: formValue.status ?? 'active'
    };

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.enrollmentService.createEnrollment(enrollmentData).subscribe({

      next: (response) => {

        this.successMessage =
          `${response.student_name} has been enrolled in ${response.course_name} successfully!`;

        this.submitting = false;

        this.enrollmentForm.reset({
          student: null,
          course: null,
          status: 'active'
        });

      },

      error: (error) => {

        console.error('Enrollment failed:', error);

        this.errorMessage =
          error.message || 'Unable to register enrollment.';

        this.submitting = false;

      }

    });
  }
}
