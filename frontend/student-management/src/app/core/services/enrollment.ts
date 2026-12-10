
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
  timeout
} from 'rxjs/operators';

import {
  Enrollment,
  EnrollmentCreate,
  EnrollmentUpdate
} from './models/enrollment.model';

@Injectable({
  providedIn: 'root'
})
export class EnrollmentService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/enrollments/';

  // GET: Retrieve all enrollments
  getEnrollments(): Observable<Enrollment[]> {

    return this.http.get<Enrollment[]>(this.apiUrl).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // GET: Retrieve one enrollment
  getEnrollment(id: number): Observable<Enrollment> {

    return this.http.get<Enrollment>(
      `${this.apiUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // POST: Create a new enrollment
  createEnrollment(data: EnrollmentCreate): Observable<Enrollment> {

    return this.http.post<Enrollment>(
      this.apiUrl,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // PUT: Completely update an enrollment
 updateEnrollment(
  id: number,
  data: EnrollmentUpdate
): Observable<Enrollment> {

    return this.http.put<Enrollment>(
      `${this.apiUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // PATCH: Partially update an enrollment
  patchEnrollment(
    id: number,
    data: EnrollmentUpdate
  ): Observable<Enrollment> {

    return this.http.patch<Enrollment>(
      `${this.apiUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // DELETE: Remove an enrollment
  deleteEnrollment(id: number): Observable<void> {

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

    console.error('Enrollment API Error:', error);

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
