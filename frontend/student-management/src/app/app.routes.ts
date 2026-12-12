
import { Routes } from '@angular/router';

import { Dashboard } from './features/dashboard/dashboard';
import { StudentDashboard } from './features/student-dashboard/student-dashboard';

import { StudentList } from './features/students/student-list/student-list';
import { StudentForm } from './features/students/student-form/student-form';
import { StudentDetail } from './features/students/student-detail/student-detail';
import { StudentEdit } from './features/students/student-edit/student-edit';

import { CourseList } from './features/courses/course-list/course-list';
import { CourseForm } from './features/courses/course-form/course-form';
import { CourseDetail } from './features/courses/course-detail/course-detail';
import { CourseEdit } from './features/courses/course-edit/course-edit';

import { EnrollmentForm } from './features/enrollments/enrollment-form/enrollment-form';
import { EnrollmentList } from './features/enrollments/enrollment-list/enrollment-list';

import { Login } from './features/auth/login/login';
import { ChangePassword } from './features/auth/change-password/change-password';

import { authGuard } from './core/guards/auth-guard';
import { InvoiceList } from './features/finance/invoice-list/invoice-list';
import { InvoiceDetail } from './features/finance/invoice-detail/invoice-detail';
import { InvoiceForm } from './features/finance/invoice-form/invoice-form';

//payment management - Administrator and Staff
import { PaymentList } from './features/finance/payment-list/payment-list';
import { PaymentForm } from './features/finance/payment-form/payment-form';
import { PaymentDetail } from './features/finance/payment-detail/payment-detail';

// examination management - Administrator and Staff
import { ExaminationList } from './features/examinations/examination-list/examination-list';
import { ExaminationForm } from './features/examinations/examination-form/examination-form';
import { ExaminationDetail } from './features/examinations/examination-detail/examination-detail';
import { ExaminationResults } from './features/examinations/examination-results/examination-results';

// student examination results - Student
import { StudentExaminationResults } from './features/student-dashboard/student-examination-results/student-examination-results';

// examination reports - Administrator and Staff
import { ExaminationReports } from './features/examinations/examination-reports/examination-reports';




export const routes: Routes = [

  // Public route
  { path: 'login', component: Login },

  // All authenticated users
  {
    path: 'change-password',
    component: ChangePassword,
    canActivate: [authGuard]
  },

  // Administrator and Staff dashboard
  {
    path: '',
    component: Dashboard,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

  // Student dashboard
  {
    path: 'student-dashboard',
    component: StudentDashboard,
    canActivate: [authGuard],
    data: { roles: ['STUDENT'] }
  },

  // Student management - Administrator and Staff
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

  // Course management - Administrator and Staff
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

  // Enrollment management - Administrator and Staff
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

  // Finance management - Administrator and Staff
  {
    path: 'finance/invoices',
    component: InvoiceList,
    canActivate: [authGuard],
    data: { roles: ['ADMIN', 'STAFF'] }
  },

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

  // Payment management - Administrator and Staff
  {
    path: 'finance/payments',
    component: PaymentList,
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

  // Examination management - Administrator and Staff
{
  path: 'examinations/new',
  component: ExaminationForm,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF'] }
},

{
  path: 'examinations/:id/edit',
  component: ExaminationForm,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF'] }
},

{
  path: 'examinations/results',
  component: ExaminationResults,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF'] }
},

{
  path: 'examinations/reports',
  component: ExaminationReports,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF'] }
},

{
  path: 'examinations/:id',
  component: ExaminationDetail,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF', 'STUDENT'] }
},

{
  path: 'examinations',
  component: ExaminationList,
  canActivate: [authGuard],
  data: { roles: ['ADMIN', 'STAFF', 'STUDENT'] }
},


  // Student examination results - Student
  {
    path: 'examinations/results',
    component: StudentExaminationResults,
    canActivate: [authGuard],
    data: { roles: ['STUDENT'] }
  },


  // Unknown routes
  { path: '**', redirectTo: '' }
];
