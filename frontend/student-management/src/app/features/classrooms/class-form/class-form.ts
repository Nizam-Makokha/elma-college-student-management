import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ClassroomService } from '../../../core/services/classroom';
import { CourseService } from '../../../core/services/course';

import {
  ClassGroup,
  ClassGroupCreate,
  ClassGroupUpdate
} from '../../../core/services/models/classroom.model';

import { Course } from '../../../core/services/models/course.model';

@Component({
  selector: 'app-class-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './class-form.html',
  styleUrl: './class-form.css'
})
export class ClassForm implements OnInit {

  private classroomService = inject(ClassroomService);
  private courseService = inject(CourseService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  classId: number | null = null;
  isEditMode = false;

  courses: Course[] = [];

  formData = {
    name: '',
    code: '',
    course: 0,
    capacity: 30,
    status: 'active' as 'active' | 'inactive'
  };

  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.classId = Number(id);
      this.isEditMode = true;
    }

    this.loadCourses();
  }

  // Load available courses before displaying the form.
  loadCourses(): void {
    this.loading = true;
    this.errorMessage = '';

    this.courseService.getCourses().subscribe({
      next: (data: Course[]) => {

        this.courses = data.filter(course => course.status);

        if (this.isEditMode && this.classId !== null) {
          this.loadClass(this.classId);
        } else {
          this.loading = false;
        }
      },

      error: (error) => {
        console.error('Course loading failed:', error);

        this.errorMessage =
          error.error?.detail ||
          error.message ||
          'Unable to load courses. Please try again.';

        this.loading = false;
      }
    });
  }

  // Load existing class details when editing.
  loadClass(id: number): void {
    this.loading = true;

    this.classroomService.getClass(id).subscribe({
      next: (classGroup: ClassGroup) => {

        this.formData = {
          name: classGroup.name,
          code: classGroup.code,
          course: classGroup.course,
          capacity: classGroup.capacity,
          status: classGroup.status
        };

        // Include the existing course even if it is inactive.
        if (!this.courses.some(course => course.id === classGroup.course)) {

          this.courseService.getCourse(classGroup.course).subscribe({
            next: (course: Course) => {
              this.courses = [...this.courses, course];
              this.loading = false;
            },

            error: (error) => {
              console.error('Existing course loading failed:', error);

              this.errorMessage =
                'The existing course could not be loaded.';

              this.loading = false;
            }
          });

        } else {
          this.loading = false;
        }
      },

      error: (error) => {
        console.error('Class loading failed:', error);

        this.errorMessage =
          error.error?.detail ||
          error.message ||
          'Unable to load class details.';

        this.loading = false;
      }
    });
  }

  // Create a new class or update an existing class.
  saveClass(): void {

    this.errorMessage = '';
    this.successMessage = '';

    const name = this.formData.name.trim();
    const code = this.formData.code.trim();
    const capacity = Number(this.formData.capacity);
    const course = Number(this.formData.course);

    if (!name || !code || !course || !Number.isInteger(capacity) || capacity < 1) {
      this.errorMessage =
        'Please complete all required fields correctly.';

      return;
    }

    this.saving = true;

    if (this.isEditMode && this.classId !== null) {

      const updateData: ClassGroupUpdate = {
        name,
        code,
        course,
        capacity,
        status: this.formData.status
      };

      this.classroomService.updateClass(
        this.classId,
        updateData
      ).subscribe({

        next: () => {
          this.successMessage = 'Class updated successfully.';
          this.saving = false;
          this.router.navigate(['/classrooms']);
        },

        error: (error) => {
          console.error('Class update failed:', error);

          this.errorMessage =
            error.error?.detail ||
            error.error?.code?.[0] ||
            error.message ||
            'Unable to update class.';

          this.saving = false;
        }
      });

    } else {

      const createData: ClassGroupCreate = {
        name,
        code,
        course,
        capacity,
        status: this.formData.status
      };

      this.classroomService.createClass(createData).subscribe({

        next: () => {
          this.successMessage = 'Class created successfully.';
          this.saving = false;
          this.router.navigate(['/classrooms']);
        },

        error: (error) => {
          console.error('Class creation failed:', error);

          this.errorMessage =
            error.error?.detail ||
            error.error?.code?.[0] ||
            error.message ||
            'Unable to create class.';

          this.saving = false;
        }
      });
    }
  }
}
