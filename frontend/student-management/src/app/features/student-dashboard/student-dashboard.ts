
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { forkJoin, of } from 'rxjs';

import {
  catchError,
  finalize,
  map,
  switchMap
} from 'rxjs/operators';

// Services
import { AuthService } from '../../core/services/auth';
import { StudentService } from '../../core/services/student';
import { EnrollmentService } from '../../core/services/enrollment';
import { CourseService } from '../../core/services/course';
import { FinanceService } from '../../core/services/finance';
import { ExaminationService } from '../../core/services/examination';
import { ClassroomService } from '../../core/services/classroom';

// Models
import { Student } from '../../core/services/models/student.model';
import { Enrollment } from '../../core/services/models/enrollment.model';
import { Course } from '../../core/services/models/course.model';

import {
  FeeInvoice,
  Payment
} from '../../core/services/models/finance.model';

import {
  Examination,
  ExaminationResult
} from '../../core/services/models/examination.model';

import {
  ClassGroup,
  TimetableSession
} from '../../core/services/models/classroom.model';


// Interfaces
interface StudentCourseSummary {
  enrollment: Enrollment;
  course: Course;
}

interface StudentResultSummary extends ExaminationResult {
  exam?: Examination;
}

interface StudentClassSummary {
  classGroup: ClassGroup;
  sessions: TimetableSession[];
}

interface DashboardData {
  student: Student | null;
  courses: StudentCourseSummary[];
  invoices: FeeInvoice[];
  payments: Payment[];
  examinations: Examination[];
  results: ExaminationResult[];
}


@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.css'
})
export class StudentDashboard implements OnInit {

  // Services
  private authService = inject(AuthService);
  private studentService = inject(StudentService);
  private enrollmentService = inject(EnrollmentService);
  private courseService = inject(CourseService);
  private financeService = inject(FinanceService);
  private examinationService = inject(ExaminationService);
  private classroomService = inject(ClassroomService);
  private cdr = inject(ChangeDetectorRef);

  // Student information
  student: Student | null = null;

  // Academic information
  enrolledCourses: StudentCourseSummary[] = [];
  assignedClasses: StudentClassSummary[] = [];

  upcomingExaminations: Examination[] = [];
  recentResults: StudentResultSummary[] = [];

  // Financial information
  invoices: FeeInvoice[] = [];
  recentPayments: Payment[] = [];

  // Loading and errors
  loading = true;
  errorMessage = '';

  // Academic statistics
  totalCourses = 0;
  activeCourses = 0;
  completedCourses = 0;

  // Financial statistics
  totalFees = 0;
  totalPaid = 0;
  outstandingBalance = 0;

  // Examination statistics
  examinationAverage = 0;


  ngOnInit(): void {
    this.loadDashboard();
  }


  // ==========================================
  // LOAD STUDENT DASHBOARD
  // ==========================================

  loadDashboard(): void {

    this.loading = true;
    this.errorMessage = '';

    this.authService.getCurrentUser().pipe(

      switchMap(user => {

        if (!user.student_id) {
          throw new Error(
            'Your account is not linked to a student record. Please contact the administrator.'
          );
        }

        return forkJoin({

          student: this.studentService.getStudent(user.student_id),

          enrollments: this.enrollmentService.getEnrollments().pipe(
            catchError(error => {
              console.error('Unable to load enrollments:', error);
              return of([] as Enrollment[]);
            })
          ),

          invoices: this.financeService.getInvoices().pipe(
            catchError(error => {
              console.error('Unable to load student invoices:', error);
              return of([] as FeeInvoice[]);
            })
          ),

          payments: this.financeService.getPayments().pipe(
            catchError(error => {
              console.error('Unable to load student payments:', error);
              return of([] as Payment[]);
            })
          ),

          examinations: this.examinationService.getExaminations().pipe(
            catchError(error => {
              console.error('Unable to load examinations:', error);
              return of([] as Examination[]);
            })
          ),

          results: this.examinationService.getResults().pipe(
            catchError(error => {
              console.error('Unable to load examination results:', error);
              return of([] as ExaminationResult[]);
            })
          )

        }).pipe(

          switchMap(data => {

            const enrollments = this.extractArray<Enrollment>(
              data.enrollments
            );

            const courseRequests = enrollments.map(enrollment =>
              this.courseService.getCourse(enrollment.course).pipe(

                map(course => ({
                  enrollment,
                  course
                })),

                catchError(error => {
                  console.error(
                    `Unable to load course ${enrollment.course}:`,
                    error
                  );

                  return of(null);
                })

              )
            );

            const coursesRequest = courseRequests.length
              ? forkJoin(courseRequests)
              : of([]);

            return coursesRequest.pipe(

              map(courseData => {

                const courses = courseData.filter(
                  (item): item is StudentCourseSummary => item !== null
                );

                return {
                  student: data.student,
                  courses,
                  invoices: this.extractArray<FeeInvoice>(data.invoices),
                  payments: this.extractArray<Payment>(data.payments),
                  examinations: this.extractArray<Examination>(
                    data.examinations
                  ),
                  results: this.extractArray<ExaminationResult>(
                    data.results
                  )
                } as DashboardData;

              })

            );

          })

        );

      }),

      catchError(error => {

        console.error('Student dashboard error:', error);

        this.errorMessage =
          error.message ||
          'Unable to load your dashboard. Please try again.';

        return of({
          student: null,
          courses: [],
          invoices: [],
          payments: [],
          examinations: [],
          results: []
        } as DashboardData);

      }),

      finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      })

    ).subscribe(data => {

      this.student = data.student;
      this.enrolledCourses = data.courses;

      this.invoices = data.invoices.filter(
        invoice => invoice.status !== 'cancelled'
      );

      this.recentPayments = [...data.payments]
        .sort((a, b) =>
          new Date(b.payment_date).getTime() -
          new Date(a.payment_date).getTime()
        )
        .slice(0, 5);

      this.calculateAcademicSummary();
      this.calculateFinanceSummary();

      this.loadUpcomingExaminations(data.examinations);
      this.loadRecentResults(data.results, data.examinations);

      // Load the student's own assigned classes and timetable
      this.loadAssignedClasses();

      this.cdr.detectChanges();

    });

  }


  // ==========================================
  // LOAD STUDENT'S ASSIGNED CLASSES
  // ==========================================

  private loadAssignedClasses(): void {

    this.assignedClasses = [];

    const activeAssignedClassIds = new Set(
      this.enrolledCourses

        .filter(item =>
          item.enrollment.status === 'active' &&
          item.enrollment.class_group != null
        )

        .map(item => item.enrollment.class_group as number)
    );

    if (activeAssignedClassIds.size === 0) {
      this.assignedClasses = [];
      this.cdr.detectChanges();
      return;
    }

    // The backend student endpoint returns only the student's
    // assigned active classes.

    this.classroomService.getClasses().pipe(

      map(response =>
        this.extractArray<ClassGroup>(response)
      ),

      map(classes =>
        classes.filter(classGroup =>
          activeAssignedClassIds.has(classGroup.id)
        )
      ),

      switchMap(classes => {

        if (classes.length === 0) {
          return of([] as StudentClassSummary[]);
        }

        return forkJoin(

          classes.map(classGroup =>

            this.classroomService.getSessions(classGroup.id).pipe(

              map(response => ({
                classGroup,
                sessions: this.extractArray<TimetableSession>(response)
              })),

              catchError(error => {

                console.error(
                  `Unable to load timetable for ${classGroup.name}:`,
                  error
                );

                return of({
                  classGroup,
                  sessions: []
                });

              })

            )

          )

        );

      }),

      catchError(error => {

        console.error('Unable to load assigned classes:', error);

        return of([] as StudentClassSummary[]);

      })

    ).subscribe(classes => {

      this.assignedClasses = classes;

      this.cdr.detectChanges();

    });

  }


  // ==========================================
  // ACADEMIC SUMMARY
  // ==========================================

  private calculateAcademicSummary(): void {

    this.totalCourses = this.enrolledCourses.length;

    this.activeCourses = this.enrolledCourses.filter(
      item => item.enrollment.status === 'active'
    ).length;

    this.completedCourses = this.enrolledCourses.filter(
      item => item.enrollment.status === 'completed'
    ).length;

  }


  // ==========================================
  // FINANCIAL SUMMARY
  // ==========================================

  private calculateFinanceSummary(): void {

    this.totalFees = this.invoices.reduce(
      (total, invoice) => total + Number(invoice.amount || 0),
      0
    );

    this.totalPaid = this.invoices.reduce(
      (total, invoice) => total + Number(invoice.total_paid || 0),
      0
    );

    this.outstandingBalance = this.invoices.reduce(
      (total, invoice) => total + Number(invoice.balance || 0),
      0
    );

  }


  // ==========================================
  // UPCOMING EXAMINATIONS
  // ==========================================

  private loadUpcomingExaminations(
    examinations: Examination[]
  ): void {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.upcomingExaminations = examinations

      .filter(exam =>
        exam.status === 'scheduled' &&
        new Date(`${exam.exam_date}T00:00:00`) >= today
      )

      .sort((a, b) =>
        new Date(a.exam_date).getTime() -
        new Date(b.exam_date).getTime()
      )

      .slice(0, 5);

  }


  // ==========================================
  // RECENT EXAMINATION RESULTS
  // ==========================================

  private loadRecentResults(
    results: ExaminationResult[],
    examinations: Examination[]
  ): void {

    const examMap = new Map(
      examinations.map(exam => [exam.id, exam])
    );

    this.recentResults = results

      .map(result => ({
        ...result,
        exam: examMap.get(result.examination)
      }))

      .filter(result =>
        result.exam?.status === 'published'
      )

      .sort((a, b) =>
        new Date(b.updated_at).getTime() -
        new Date(a.updated_at).getTime()
      )

      .slice(0, 5);

    if (this.recentResults.length > 0) {

      const total = this.recentResults.reduce(
        (sum, result) => sum + Number(result.percentage || 0),
        0
      );

      this.examinationAverage =
        total / this.recentResults.length;

    } else {
      this.examinationAverage = 0;
    }

  }


  // ==========================================
  // EXTRACT API ARRAY RESPONSES
  // ==========================================

  private extractArray<T>(response: unknown): T[] {

    if (Array.isArray(response)) {
      return response as T[];
    }

    if (
      response &&
      typeof response === 'object' &&
      'results' in response &&
      Array.isArray((response as { results: unknown }).results)
    ) {
      return (response as { results: T[] }).results;
    }

    return [];

  }


  // ==========================================
  // REFRESH DASHBOARD
  // ==========================================

  refresh(): void {
    this.loadDashboard();
  }

}
