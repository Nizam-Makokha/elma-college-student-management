
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { StudentService } from '../../core/services/student';
import { CourseService } from '../../core/services/course';
import { EnrollmentService } from '../../core/services/enrollment';

import { Student } from '../../core/services/models/student.model';
import { Course } from '../../core/services/models/course.model';
import { Enrollment } from '../../core/services/models/enrollment.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  private studentService = inject(StudentService);
  private courseService = inject(CourseService);
  private enrollmentService = inject(EnrollmentService);
  private cdr = inject(ChangeDetectorRef);

  students: Student[] = [];
  courses: Course[] = [];
  enrollments: Enrollment[] = [];

  totalStudents = 0;
  totalCourses = 0;
  activeCourses = 0;

  totalEnrollments = 0;
  activeEnrollments = 0;
  completedEnrollments = 0;
  cancelledEnrollments = 0;

  recentRegistrations = 0;

  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {

    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      students: this.studentService.getStudents(),
      courses: this.courseService.getCourses(),
      enrollments: this.enrollmentService.getEnrollments()
    })
    .pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    )
    .subscribe({

      next: ({ students, courses, enrollments }) => {

        this.students = [...students].sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        );

        this.courses = courses;
        this.enrollments = enrollments;

        // Student statistics
        this.totalStudents = students.length;

        // Course statistics
        this.totalCourses = courses.length;

        this.activeCourses = courses.filter(
          course => course.status === true
        ).length;

        // Enrollment statistics
        this.totalEnrollments = enrollments.length;

        this.activeEnrollments = enrollments.filter(
          enrollment => enrollment.status === 'active'
        ).length;

        this.completedEnrollments = enrollments.filter(
          enrollment => enrollment.status === 'completed'
        ).length;

        this.cancelledEnrollments = enrollments.filter(
          enrollment => enrollment.status === 'cancelled'
        ).length;

        // Students registered within the last 30 days
        const now = Date.now();
        const thirtyDays = 30 * 24 * 60 * 60 * 1000;

        this.recentRegistrations = students.filter(student => {
          const registrationDate = new Date(
            student.created_at
          ).getTime();

          const age = now - registrationDate;

          return age >= 0 && age <= thirtyDays;
        }).length;

        console.log('Dashboard statistics loaded:', {
          totalStudents: this.totalStudents,
          totalCourses: this.totalCourses,
          totalEnrollments: this.totalEnrollments,
          activeEnrollments: this.activeEnrollments,
          completedEnrollments: this.completedEnrollments,
          cancelledEnrollments: this.cancelledEnrollments
        });

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error('Dashboard loading error:', error);

        this.errorMessage =
          error.message || 'Unable to load dashboard information.';

        this.cdr.markForCheck();
      }
    });
  }

  get activePercentage(): number {
    return this.totalEnrollments
      ? (this.activeEnrollments / this.totalEnrollments) * 100
      : 0;
  }

  get completedPercentage(): number {
    return this.totalEnrollments
      ? (this.completedEnrollments / this.totalEnrollments) * 100
      : 0;
  }

  get cancelledPercentage(): number {
    return this.totalEnrollments
      ? (this.cancelledEnrollments / this.totalEnrollments) * 100
      : 0;
  }
}
