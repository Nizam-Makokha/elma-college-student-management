

import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { CourseService } from '../../../core/services/course';
import { Course } from '../../../core/services/models/course.model';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-course-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './course-list.html',
  styleUrl: './course-list.css'
})
export class CourseList implements OnInit {

  private authService = inject(AuthService);
  
currentUser$ = this.authService.currentUser$;

  courses: Course[] = [];

  loading = true;
  errorMessage = '';
  searchTerm = '';


  constructor(
    private courseService: CourseService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCourses();
  }

  // GET: Retrieve all courses
  loadCourses(): void {

    this.loading = true;
    this.errorMessage = '';

    this.courseService.getCourses().subscribe({

      next: (data: Course[]) => {

        console.log('Courses received:', data);

        this.courses = data;
        this.loading = false;

        this.cdr.markForCheck();
      },

      error: (error: unknown) => {

        console.error('Courses loading error:', error);

        this.errorMessage = error instanceof Error
          ? error.message
          : 'Unable to load courses. Please try again.';

        this.loading = false;

        this.cdr.markForCheck();
      }

    });
  }

  // Search courses
  onSearch(event: Event): void {

    const input = event.target as HTMLInputElement;

    this.searchTerm = input.value;
  }

  // Filter courses
  get filteredCourses(): Course[] {

    const term = this.searchTerm.toLowerCase().trim();

    if (!term) {
      return this.courses;
    }

    return this.courses.filter(course =>
      course.name.toLowerCase().includes(term) ||
      course.code.toLowerCase().includes(term) ||
      course.description.toLowerCase().includes(term)
    );
  }


  get activeCourses(): number {
  return this.courses.filter(course => course.status).length;
}

get inactiveCourses(): number {
  return this.courses.filter(course => !course.status).length;
}

  // Refresh course list
  refreshCourses(): void {
    this.loadCourses();
  }

}


