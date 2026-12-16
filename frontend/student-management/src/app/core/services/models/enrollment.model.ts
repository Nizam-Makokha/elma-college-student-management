
export type EnrollmentStatus =
  | 'active'
  | 'completed'
  | 'cancelled';

// Enrollment returned by Django API
export interface Enrollment {
  id: number;

  student: number;
  student_name: string;

  course: number;
  course_name: string;
  course_code: string;

  class_group: number | null;
  class_group_name: string | null;
  class_group_code: string | null;

  enrolled_at: string;

  status: EnrollmentStatus;
}
// Data required when creating an enrollment
export interface EnrollmentCreate {
  student: number;
  course: number;
  status: EnrollmentStatus;
}

// Data for partially updating an enrollment
export interface EnrollmentUpdate {
  student?: number;
  course?: number;
  status?: EnrollmentStatus;
}
