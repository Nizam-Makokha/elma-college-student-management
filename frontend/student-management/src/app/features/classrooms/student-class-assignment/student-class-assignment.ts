
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { EnrollmentService } from '../../../core/services/enrollment';
import { ClassroomService } from '../../../core/services/classroom';

import { Enrollment } from '../../../core/services/models/enrollment.model';

import {
  ClassGroup,
  ClassAssignmentResponse
} from '../../../core/services/models/classroom.model';

@Component({
  selector: 'app-student-class-assignment',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-class-assignment.html',
  styleUrl: './student-class-assignment.css'
})
export class StudentClassAssignment implements OnInit {

  private enrollmentService = inject(EnrollmentService);
  private classroomService = inject(ClassroomService);

  enrollments: Enrollment[] = [];
  classes: ClassGroup[] = [];

  selectedClasses: Record<number, number> = {};

  searchTerm = '';
  filterStatus: 'all' | 'assigned' | 'unassigned' = 'all';

  loading = false;
  savingEnrollmentId: number | null = null;

  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadData();
  }

  // Load enrollments and classes.
  loadData(): void {
    this.loading = true;
    this.errorMessage = '';

    let enrollmentsLoaded = false;
    let classesLoaded = false;

    const finishLoading = (): void => {
      if (enrollmentsLoaded && classesLoaded) {
        this.loading = false;
      }
    };

    this.enrollmentService.getEnrollments().subscribe({
      next: (data: Enrollment[]) => {
        this.enrollments = data.filter(
          enrollment => enrollment.status === 'active'
        );

        enrollmentsLoaded = true;
        finishLoading();
      },
      error: (error) => {
        console.error('Enrollment loading failed:', error);
        this.errorMessage =
          error.message || 'Unable to load student enrollments.';
        enrollmentsLoaded = true;
        finishLoading();
      }
    });

    this.classroomService.getClasses().subscribe({
      next: (data: ClassGroup[]) => {
        this.classes = data.filter(
          classGroup => classGroup.status === 'active'
        );

        classesLoaded = true;
        finishLoading();
      },
      error: (error) => {
        console.error('Class loading failed:', error);
        this.errorMessage =
          error.message || 'Unable to load available classes.';
        classesLoaded = true;
        finishLoading();
      }
    });
  }

  // Return classes belonging to the student's enrolled course.
  getMatchingClasses(enrollment: Enrollment): ClassGroup[] {
    return this.classes.filter(
      classGroup => classGroup.course === enrollment.course
    );
  }

  // Search and filter enrollments.
  get filteredEnrollments(): Enrollment[] {
    return this.enrollments.filter(enrollment => {

      const search = this.searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search ||
        enrollment.student_name.toLowerCase().includes(search) ||
        enrollment.course_name.toLowerCase().includes(search) ||
        enrollment.course_code.toLowerCase().includes(search) ||
        String(enrollment.student).includes(search);

      const assigned = enrollment.class_group !== null;

      const matchesStatus =
        this.filterStatus === 'all' ||
        (this.filterStatus === 'assigned' && assigned) ||
        (this.filterStatus === 'unassigned' && !assigned);

      return matchesSearch && matchesStatus;
    });
  }

  get assignedCount(): number {
    return this.enrollments.filter(
      enrollment => enrollment.class_group !== null
    ).length;
  }

  get unassignedCount(): number {
    return this.enrollments.length - this.assignedCount;
  }

  get totalActiveStudents(): number {
    return this.enrollments.length;
  }

  getAvailablePlaces(classGroup: ClassGroup): number {
    return Math.max(
      0,
      classGroup.capacity - classGroup.enrolled_count
    );
  }

  // Assign or move a student to another class.
  assignClass(enrollment: Enrollment): void {

    const classGroupId = Number(
      this.selectedClasses[enrollment.id]
    );

    if (!classGroupId) {
      this.errorMessage = 'Please select a class first.';
      this.successMessage = '';
      return;
    }

    const selectedClass = this.classes.find(
      classGroup => classGroup.id === classGroupId
    );

    if (!selectedClass) {
      this.errorMessage = 'The selected class is unavailable.';
      return;
    }

    if (selectedClass.course !== enrollment.course) {
      this.errorMessage =
        'You can only assign a student to a class belonging to their enrolled course.';
      return;
    }

    if (
      enrollment.class_group === classGroupId
    ) {
      this.errorMessage =
        'This student is already assigned to the selected class.';
      return;
    }

    if (this.getAvailablePlaces(selectedClass) < 1) {
      this.errorMessage =
        'The selected class has reached its capacity.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.savingEnrollmentId = enrollment.id;

    this.classroomService.assignStudentToClass(
      enrollment.id,
      classGroupId
    ).subscribe({

      next: (response: ClassAssignmentResponse) => {

        this.successMessage =
          `${response.student_name} has been assigned to ${response.class_name} successfully.`;

        this.savingEnrollmentId = null;

        delete this.selectedClasses[enrollment.id];

        // Reload current assignments and class capacities.
        this.loadData();
      },

      error: (error) => {
        console.error('Class assignment failed:', error);

        this.errorMessage =
          error.message || 'Unable to assign student to class.';

        this.savingEnrollmentId = null;
      }
    });
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }
}
