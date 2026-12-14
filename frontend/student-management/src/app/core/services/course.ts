
import { Injectable, inject } from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import {
  Observable,
  throwError,
  TimeoutError
} from 'rxjs';

import {
  catchError,
  timeout,
  map
} from 'rxjs/operators';

import {
  Course,
  CourseCreate
} from './models/course.model';

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

@Injectable({
  providedIn: 'root'
})
export class CourseService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/courses/';

  // GET: Retrieve all courses
  getCourses(): Observable<Course[]> {

    console.log('Fetching courses from:', this.apiUrl);

    return this.http.get<Course[] | PaginatedResponse<Course>>(
      this.apiUrl
    ).pipe(
      timeout(10000),

      map(response => {
        return Array.isArray(response)
          ? response
          : response.results;
      }),

      catchError(this.handleError)
    );
  }

  // GET: Retrieve one course
  getCourse(id: number): Observable<Course> {

    return this.http.get<Course>(
      `${this.apiUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // POST: Register a new course
  createCourse(data: CourseCreate): Observable<Course> {

    return this.http.post<Course>(
      this.apiUrl,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // PUT: Update an entire course
  updateCourse(
    id: number,
    data: CourseCreate
  ): Observable<Course> {

    return this.http.put<Course>(
      `${this.apiUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // PATCH: Partially update a course
  patchCourse(
    id: number,
    data: Partial<CourseCreate>
  ): Observable<Course> {

    return this.http.patch<Course>(
      `${this.apiUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // DELETE: Remove a course
  deleteCourse(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // Handle API errors
  private handleError(
    error: HttpErrorResponse | TimeoutError
  ) {

    console.error('Course API Error:', error);

    let message = 'An unexpected error occurred.';

    if (error instanceof TimeoutError) {

      message = 'The request timed out. Please check your connection.';

    } else if (error instanceof HttpErrorResponse) {

      if (error.error && typeof error.error === 'object') {
        message = JSON.stringify(error.error);
      } else {
        message = error.message;
      }
    }

    return throwError(() => new Error(message));
  }
}
