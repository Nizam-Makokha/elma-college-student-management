
export type ClassStatus = 'active' | 'inactive';

export type SessionDay =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type SessionType =
  | 'lecture'
  | 'practical'
  | 'tutorial';

export interface ClassGroup {
  id: number;
  name: string;
  code: string;
  course: number;
  course_name: string;
  course_code: string;
  capacity: number;
  enrolled_count: number;
  status: ClassStatus;
  created_at: string;
  updated_at: string;
}

export interface ClassGroupCreate {
  name: string;
  code: string;
  course: number;
  capacity: number;
  status: ClassStatus;
}

export interface ClassGroupUpdate {
  name?: string;
  code?: string;
  course?: number;
  capacity?: number;
  status?: ClassStatus;
}

export interface TimetableSession {
  id: number;
  class_group: number;
  class_name: string;
  class_code: string;
  course_name: string;
  title: string;
  day: SessionDay;
  start_time: string;
  end_time: string;
  instructor: number;
  instructor_name: string;
  venue: string;
  session_type: SessionType;
  created_at: string;
  updated_at: string;
}

export interface TimetableSessionCreate {
  class_group: number;
  title: string;
  day: SessionDay;
  start_time: string;
  end_time: string;
  instructor: number;
  venue: string;
  session_type: SessionType;
}

export interface TimetableSessionUpdate {
  class_group?: number;
  title?: string;
  day?: SessionDay;
  start_time?: string;
  end_time?: string;
  instructor?: number;
  venue?: string;
  session_type?: SessionType;
}

export interface ClassAssignmentResponse {
  message: string;
  enrollment_id: number;
  student_name: string;
  admission_number: string;
  course_name: string;
  class_group_id: number;
  class_name: string;
  class_code: string;
  capacity: number;
}
