
export interface Student {
  id: number;
  name: string;
  admission_number: string;
  email: string;
  course: string;
  age: number;
  created_at: string;
}

export interface StudentCreate {
  name: string;
  admission_number: string;
  email: string;
  course: string;
  age: number;
}

export interface StudentRegistrationResponse {
  message: string;
  student: Student;
  username: string;
  temporary_password: string;
  must_change_password: boolean;
}
