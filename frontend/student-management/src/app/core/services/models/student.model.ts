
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
