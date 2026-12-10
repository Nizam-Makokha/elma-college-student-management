
export interface Course {
  id: number;
  name: string;
  code: string;
  description: string;
  duration: string;
  fee: string;
  status: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseCreate {
  name: string;
  code: string;
  description: string;
  duration: string;
  fee: string;
  status: boolean;
}

export interface CourseUpdate {
  name?: string;
  code?: string;
  description?: string;
  duration?: string;
  fee?: string;
  status?: boolean;
}
