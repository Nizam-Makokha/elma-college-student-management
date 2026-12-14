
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

 loadCourses(): void {
  this.loading = true;
  console.log('1. Loading courses started');

  this.courseService.getCourses().subscribe({
    next: (data) => {
      console.log('2. Courses received:', data);
      console.log('3. Is array:', Array.isArray(data));

      this.courses = data.filter(course => course.status);

      console.log('4. Active courses:', this.courses);

      this.loading = false;
      console.log('5. Loading completed');
    },
    error: (error) => {
      console.error('Course loading failed:', error);
      this.errorMessage = error.message || 'Unable to load courses.';
      this.loading = false;
    }
  });
}

  loadClass(id: number): void {
    this.classroomService.getClass(id).subscribe({
      next: (classGroup: ClassGroup) => {
        this.formData = {
          name: classGroup.name,
          code: classGroup.code,
          course: classGroup.course,
          capacity: classGroup.capacity,
          status: classGroup.status
        };

        // Include the existing course even if it has since become inactive.
        if (!this.courses.some(course => course.id === classGroup.course)) {
          this.courseService.getCourse(classGroup.course).subscribe({
            next: course => this.courses = [...this.courses, course],
            error: () => {
              this.errorMessage = 'The existing course could not be loaded.';
            }
          });
        }

        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = error.message || 'Unable to load class details.';
        this.loading = false;
      }
    });
  }

  saveClass(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (
      !this.formData.name.trim() ||
      !this.formData.code.trim() ||
      !this.formData.course ||
      this.formData.capacity < 1
    ) {
      this.errorMessage = 'Please complete all required fields correctly.';
      return;
    }

    this.saving = true;

    if (this.isEditMode && this.classId) {
      const updateData: ClassGroupUpdate = {
        name: this.formData.name.trim(),
        code: this.formData.code.trim(),
        course: Number(this.formData.course),
        capacity: Number(this.formData.capacity),
        status: this.formData.status
      };

      this.classroomService.updateClass(this.classId, updateData).subscribe({
        next: () => {
          this.successMessage = 'Class updated successfully.';
          this.saving = false;
          this.router.navigate(['/classrooms']);
        },
        error: (error) => {
          this.errorMessage = error.message || 'Unable to update class.';
          this.saving = false;
        }
      });

    } else {
      const createData: ClassGroupCreate = {
        name: this.formData.name.trim(),
        code: this.formData.code.trim(),
        course: Number(this.formData.course),
        capacity: Number(this.formData.capacity),
        status: this.formData.status
      };

      this.classroomService.createClass(createData).subscribe({
        next: () => {
          this.successMessage = 'Class created successfully.';
          this.saving = false;
          this.router.navigate(['/classrooms']);
        },
        error: (error) => {
          this.errorMessage = error.message || 'Unable to create class.';
          this.saving = false;
        }
      });
    }
  }
}
