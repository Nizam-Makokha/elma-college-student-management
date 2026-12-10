
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize, map, switchMap } from 'rxjs/operators';

import { AuthService } from '../../core/services/auth';
import { StudentService } from '../../core/services/student';
import { EnrollmentService } from '../../core/services/enrollment';
import { CourseService } from '../../core/services/course';

import { Student } from '../../core/services/models/student.model';
import { Enrollment } from '../../core/services/models/enrollment.model';
import { Course } from '../../core/services/models/course.model';

interface StudentCourseSummary {
  enrollment: Enrollment;
  course: Course;
}

interface DashboardData {
  student: Student | null;
  courses: StudentCourseSummary[];
}

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.css'
})
export class StudentDashboard implements OnInit {

  private authService = inject(AuthService);
  private studentService = inject(StudentService);
  private enrollmentService = inject(EnrollmentService);
  private courseService = inject(CourseService);
  private cdr = inject(ChangeDetectorRef);

  student: Student | null = null;
  enrolledCourses: StudentCourseSummary[] = [];

  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {

    this.authService.getCurrentUser().pipe(

      switchMap(user => {

        if (!user.student_id) {
          this.errorMessage =
            'Your account is not linked to a student record. Please contact the administrator.';

          return of({
            student: null,
            courses: []
          } as DashboardData);
        }

        return forkJoin({
          student: this.studentService.getStudent(user.student_id),
          enrollments: this.enrollmentService.getEnrollments()
        }).pipe(

          switchMap(({ student, enrollments }) => {

            if (enrollments.length === 0) {
              return of({
                student,
                courses: []
              } as DashboardData);
            }

            return forkJoin(
              enrollments.map(enrollment =>
                this.courseService.getCourse(enrollment.course).pipe(
                  map(course => ({
                    enrollment,
                    course
                  }))
                )
              )
            ).pipe(
              map(courses => ({
                student,
                courses
              }))
            );
          })
        );
      }),

      catchError(error => {
        console.error('Student dashboard error:', error);

        this.errorMessage =
          'Unable to load your dashboard. Please try again.';

        return of({
          student: null,
          courses: []
        } as DashboardData);
      }),

      finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      })

    ).subscribe(data => {

      this.student = data.student;
      this.enrolledCourses = data.courses;

      this.cdr.detectChanges();
    });
  }
}
