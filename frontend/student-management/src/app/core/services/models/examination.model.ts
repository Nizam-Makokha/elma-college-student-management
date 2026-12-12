
export type ExaminationType =
  | 'cat'
  | 'midterm'
  | 'final'
  | 'practical'
  | 'supplementary';

export type ExaminationStatus =
  | 'draft'
  | 'scheduled'
  | 'completed'
  | 'published'
  | 'cancelled';

export interface Examination {
  id: number;
  course: number;
  course_name: string;
  title: string;
  exam_type: ExaminationType;
  exam_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  maximum_marks: string | number;
  pass_marks: string | number;
  status: ExaminationStatus;
  created_at: string;
  updated_at: string;
}

export interface ExaminationCreate {
  course: number;
  title: string;
  exam_type: ExaminationType;
  exam_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  maximum_marks: string | number;
  pass_marks: string | number;
}

export interface ExaminationResult {
  id: number;
  examination: number;
  enrollment: number;
  marks_obtained: string | number;
  percentage: string | number;
  grade: string;
  remarks: string;
  student_name: string;
  admission_number: string;
  examination_title: string;
  created_at: string;
  updated_at: string;
}

export interface ExaminationResultCreate {
  examination: number;
  enrollment: number;
  marks_obtained: string | number;
  remarks: string;
}

export interface GradingScale {
  id: number;
  grade: string;
  minimum_percentage: string | number;
  maximum_percentage: string | number;
  description: string;
}

export interface GradingScaleCreate {
  grade: string;
  minimum_percentage: string | number;
  maximum_percentage: string | number;
  description: string;
}

export interface ExaminationStatusUpdate {
  status: 'scheduled' | 'completed';
}

export interface ExaminationPublishResponse {
  message: string;
  examination_id: number;
  status: ExaminationStatus;
}

export interface ExaminationStatusResponse {
  message: string;
  status: ExaminationStatus;
}
