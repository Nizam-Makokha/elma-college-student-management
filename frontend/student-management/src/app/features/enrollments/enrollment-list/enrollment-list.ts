
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { StudentService } from '../../../core/services/student';
import { CourseService } from '../../../core/services/course';
import { EnrollmentService } from '../../../core/services/enrollment';

import { Student } from '../../../core/services/models/student.model';
import { Course } from '../../../core/services/models/course.model';
import { AuthService } from '../../../core/services/auth';

import {
  Enrollment,
  EnrollmentUpdate,
  EnrollmentStatus
} from '../../../core/services/models/enrollment.model';

@Component({
  selector: 'app-enrollment-list',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './enrollment-list.html',
  styleUrl: './enrollment-list.css'
})
export class EnrollmentList implements OnInit {

  private enrollmentService = inject(EnrollmentService);
  private studentService = inject(StudentService);
  private courseService = inject(CourseService);
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  currentUser$ = this.authService.currentUser$;

  enrollments: Enrollment[] = [];
  students: Student[] = [];
  courses: Course[] = [];

  searchTerm = '';

  loading = false;
  submitting = false;

  errorMessage = '';
  successMessage = '';

  editingEnrollmentId: number | null = null;

  enrollmentForm = this.fb.group({
    student: [null as number | null, Validators.required],
    course: [null as number | null, Validators.required],
    status: ['active' as EnrollmentStatus, Validators.required]
  });

  ngOnInit(): void {
    this.loadEnrollments();
    this.loadStudents();
    this.loadCourses();
  }

  // GET: Load all enrollments
  loadEnrollments(): void {
    this.loading = true;
    this.errorMessage = '';

    this.enrollmentService.getEnrollments().subscribe({
      next: (data) => {
        this.enrollments = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading enrollments:', error);
        this.errorMessage = 'Unable to load enrollments.';
        this.loading = false;
      }
    });
  }

  // Load students for the edit form
  loadStudents(): void {
    this.studentService.getStudents().subscribe({
      next: (data) => {
        this.students = data;
      },
      error: (error) => {
        console.error('Error loading students:', error);
      }
    });
  }

  // Load active courses for the edit form
  loadCourses(): void {
    this.courseService.getCourses().subscribe({
      next: (data) => {
        this.courses = data.filter(course => course.status === true);
      },
      error: (error) => {
        console.error('Error loading courses:', error);
      }
    });
  }

  // Search enrollments
  get filteredEnrollments(): Enrollment[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.enrollments;
    }

    return this.enrollments.filter(enrollment =>
      enrollment.student_name.toLowerCase().includes(term) ||
      enrollment.course_name.toLowerCase().includes(term) ||
      enrollment.course_code.toLowerCase().includes(term) ||
      enrollment.status.toLowerCase().includes(term)
    );
  }

  // Open edit form
  editEnrollment(enrollment: Enrollment): void {
    this.editingEnrollmentId = enrollment.id;

    this.successMessage = '';
    this.errorMessage = '';

    this.enrollmentForm.patchValue({
      student: enrollment.student,
      course: enrollment.course,
      status: enrollment.status
    });
  }

  // Cancel editing
  cancelEdit(): void {
    this.editingEnrollmentId = null;

    this.enrollmentForm.reset({
      student: null,
      course: null,
      status: 'active'
    });
  }

  // PUT: Update enrollment
  updateEnrollment(): void {
    if (this.enrollmentForm.invalid || this.editingEnrollmentId === null) {
      this.enrollmentForm.markAllAsTouched();
      return;
    }

    const value = this.enrollmentForm.getRawValue();

    if (value.student === null || value.course === null) {
      return;
    }

    const enrollmentData: EnrollmentUpdate = {
      student: value.student,
      course: value.course,
      status: value.status ?? 'active'
    };

    this.submitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.enrollmentService.updateEnrollment(
      this.editingEnrollmentId,
      enrollmentData
    ).subscribe({
      next: () => {
        this.successMessage = 'Enrollment updated successfully!';
        this.submitting = false;
        this.cancelEdit();
        this.loadEnrollments();
      },
      error: (error) => {
        console.error('Error updating enrollment:', error);
        this.errorMessage =
          error.error?.detail ||
          'Unable to update enrollment.';
        this.submitting = false;
      }
    });
  }

  // DELETE: Remove enrollment
  deleteEnrollment(enrollment: Enrollment): void {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${enrollment.student_name} from ${enrollment.course_name}?`
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.enrollmentService.deleteEnrollment(enrollment.id).subscribe({
      next: () => {
        this.successMessage = 'Enrollment deleted successfully!';
        this.enrollments = this.enrollments.filter(
          item => item.id !== enrollment.id
        );
      },
      error: (error) => {
        console.error('Error deleting enrollment:', error);
        this.errorMessage = 'Unable to delete enrollment.';
      }
    });
  }
}
