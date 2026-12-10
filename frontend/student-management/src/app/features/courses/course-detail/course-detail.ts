
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import { CourseService } from '../../../core/services/course';

import { Course } from '../../../core/services/models/course.model';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './course-detail.html',
  styleUrl: './course-detail.css'
})
export class CourseDetail implements OnInit {

  course: Course | null = null;

  loading = true;
  deleting = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseService: CourseService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage = 'Invalid course ID.';
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loadCourse(id);
  }

  // GET: Retrieve one course
  loadCourse(id: number): void {

    this.courseService.getCourse(id).subscribe({

      next: (data: Course) => {

        console.log('Course received:', data);

        this.course = data;
        this.loading = false;

        this.cdr.markForCheck();
      },

      error: (error: unknown) => {

        console.error('Course details error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to load course details.';

        this.loading = false;

        this.cdr.markForCheck();
      }

    });
  }

  // DELETE: Remove a course
  deleteCourse(): void {

    if (!this.course || this.deleting) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${this.course.name}? This action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    this.deleting = true;
    this.errorMessage = '';

    this.courseService.deleteCourse(this.course.id).subscribe({

      next: () => {

        console.log('Course deleted successfully.');

        this.deleting = false;
        this.cdr.markForCheck();

        this.router.navigate(['/courses']);
      },

      error: (error: unknown) => {

        console.error('Course deletion error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to delete course.';

        this.deleting = false;

        this.cdr.markForCheck();
      }

    });
  }

}
