
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { StudentService } from '../../../core/services/student';
import { AuthService } from '../../../core/services/auth';

import { Student } from '../../../core/services/models/student.model';
import { AuthUser } from '../../../core/services/models/auth.model';

@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './student-detail.html',
  styleUrl: './student-detail.css'
})
export class StudentDetail implements OnInit {

  student: Student | null = null;
  currentUser: AuthUser | null = null;

  loading = true;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private studentService: StudentService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage = 'Invalid student ID.';
      this.loading = false;
      return;
    }

    // Retrieve the authenticated user's details.
    this.authService.getCurrentUser().subscribe({

      next: (user: AuthUser) => {

        this.currentUser = user;

        // Students can only view their own profile.
        if (
          user.role === 'STUDENT' &&
          user.student_id !== id
        ) {
          this.errorMessage =
            'You are not authorized to view this student.';

          this.loading = false;
          this.cdr.markForCheck();
          return;
        }

        this.loadStudent(id);
      },

      error: (error: any) => {
        this.handleError(error);
      }

    });

  }

  private loadStudent(id: number): void {

    this.studentService.getStudent(id).subscribe({

      next: (data: Student) => {

        this.student = data;
        this.loading = false;

        this.cdr.markForCheck();

      },

      error: (error: any) => {
        this.handleError(error);
      }

    });

  }

  private handleError(error: any): void {

    console.error('Student details error:', error);

    if (error.status === 401) {
      this.errorMessage =
        'Your session has expired. Please log in again.';
    } else if (error.status === 403) {
      this.errorMessage =
        'You do not have permission to view this student.';
    } else if (error.status === 404) {
      this.errorMessage =
        'Student not found or unavailable.';
    } else {
      this.errorMessage =
        'Unable to load student details. Please try again.';
    }

    this.loading = false;
    this.cdr.markForCheck();

  }

  get isStudent(): boolean {
    return this.currentUser?.role === 'STUDENT';
  }

  get canEditStudent(): boolean {
    return (
      this.currentUser?.role === 'ADMIN' ||
      this.currentUser?.role === 'STAFF'
    );
  }

  get backRoute(): string {
    return this.isStudent
      ? '/student-dashboard'
      : '/students';
  }

}
