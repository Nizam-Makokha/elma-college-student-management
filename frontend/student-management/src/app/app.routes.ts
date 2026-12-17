import { Routes } from '@angular/router';

import { Dashboard } from './features/dashboard/dashboard';
import { StudentDashboard } from './features/student-dashboard/student-dashboard';

// Authentication
import { Login } from './features/auth/login/login';
import { ChangePassword } from './features/auth/change-password/change-password';

// Students
import { StudentList } from './features/students/student-list/student-list';
import { StudentForm } from './features/students/student-form/student-form';
import { StudentDetail } from './features/students/student-detail/student-detail';
import { StudentEdit } from './features/students/student-edit/student-edit';

// Courses
import { CourseList } from './features/courses/course-list/course-list';
import { CourseForm } from './features/courses/course-form/course-form';
import { CourseDetail } from './features/courses/course-detail/course-detail';
import { CourseEdit } from './features/courses/course-edit/course-edit';

// Enrollments
import { EnrollmentForm } from './features/enrollments/enrollment-form/enrollment-form';
import { EnrollmentList } from './features/enrollments/enrollment-list/enrollment-list';

// Finance
import { InvoiceList } from './features/finance/invoice-list/invoice-list';
import { InvoiceDetail } from './features/finance/invoice-detail/invoice-detail';
import { InvoiceForm } from './features/finance/invoice-form/invoice-form';

import { PaymentList } from './features/finance/payment-list/payment-list';
import { PaymentForm } from './features/finance/payment-form/payment-form';
import { PaymentDetail } from './features/finance/payment-detail/payment-detail';

// Examinations
import { ExaminationList } from './features/examinations/examination-list/examination-list';
import { ExaminationForm } from './features/examinations/examination-form/examination-form';
import { ExaminationDetail } from './features/examinations/examination-detail/examination-detail';
import { ExaminationResults } from './features/examinations/examination-results/examination-results';
import { ExaminationReports } from './features/examinations/examination-reports/examination-reports';

// Student examination results
import { StudentExaminationResults } from './features/student-dashboard/student-examination-results/student-examination-results';

// Accounts
import { authGuard } from './core/guards/auth-guard';

//classrooms
import { ClassList } from './features/classrooms/class-list/class-list';
import { ClassForm } from './features/classrooms/class-form/class-form';

//student-class-assignment
import { StudentClassAssignment } from './features/classrooms/student-class-assignment/student-class-assignment';


//elections



export const routes: Routes = [

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  {
    path: 'login',
    component: Login
  },

  {
    path: 'change-password',
    component: ChangePassword,
    canActivate: [authGuard]
  },


  // ==========================================
  // DASHBOARDS
  // ==========================================

  {
    path: '',
    component: Dashboard,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'student-dashboard',
    component: StudentDashboard,
    canActivate: [authGuard],
    data: { roles: ['STUDENT'] }
  },


  // ==========================================
  // STUDENT MANAGEMENT
  // ==========================================

  {
    path: 'students',
    component: StudentList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'students/new',
    component: StudentForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'students/:id/edit',
    component: StudentEdit,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'students/:id',
    component: StudentDetail,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },


  // ==========================================
  // COURSE MANAGEMENT
  // ==========================================

  {
    path: 'courses',
    component: CourseList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'courses/new',
    component: CourseForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN'] }
  },

  {
    path: 'courses/:id/edit',
    component: CourseEdit,
    canActivate: [authGuard],
    data: { roles: ['ADMIN'] }
  },

  {
    path: 'courses/:id',
    component: CourseDetail,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },


  // ==========================================
  // ENROLLMENT MANAGEMENT
  // ==========================================

  {
    path: 'enrollments/new',
    component: EnrollmentForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'enrollments',
    component: EnrollmentList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },


  // ==========================================
  // FINANCIAL MANAGEMENT
  // ==========================================

  {
    path: 'finance/invoices/new',
    component: InvoiceForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'finance/invoices/:id',
    component: InvoiceDetail,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'finance/invoices',
    component: InvoiceList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'finance/payments/new',
    component: PaymentForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'finance/payments/:id',
    component: PaymentDetail,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'finance/payments',
    component: PaymentList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },


  // ==========================================
  // EXAMINATION MANAGEMENT
  // ==========================================

  // Create examination
  {
    path: 'examinations/new',
    component: ExaminationForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  // Examination results management
  {
    path: 'examinations/results',
    component: ExaminationResults,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  // Examination reports
  {
    path: 'examinations/reports',
    component: ExaminationReports,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  // Edit examination
  {
    path: 'examinations/:id/edit',
    component: ExaminationForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  // Examination details
  {
    path: 'examinations/:id',
    component: ExaminationDetail,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF', 'STUDENT'] }
  },

  // Examination list
  {
    path: 'examinations',
    component: ExaminationList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF', 'STUDENT'] }
  },


  // ==========================================
  // STUDENT PORTAL
  // ==========================================

  {
    path: 'student/examination-results',
    component: StudentExaminationResults,
    canActivate: [authGuard],
    data: { roles: ['STUDENT'] }
  },

   //classrooms

  {
    path: 'classrooms',
    component: ClassList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },  

  {
    path: 'classrooms/new',
    component: ClassForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  {
    path: 'classrooms/:id/edit',
    component: ClassForm,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },  

  {
  path: 'classrooms/assignments',
  component: StudentClassAssignment,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF'] }
},

  {
    path: 'classrooms/:id/assign',
    component: StudentClassAssignment,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  // ==========================================
  // UNKNOWN ROUTES
  // ==========================================


  {
    path: '**',
    redirectTo: ''
  }

];
