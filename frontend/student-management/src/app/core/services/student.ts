
import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

import {
  Student,
  StudentCreate,
  StudentRegistrationResponse
} from './models/student.model';

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/students/';

  getStudents(): Observable<Student[]> {
    return this.http.get<Student[]>(this.apiUrl).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  getStudent(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.apiUrl}${id}/`).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  createStudent(
    data: StudentCreate
  ): Observable<StudentRegistrationResponse> {

    return this.http.post<StudentRegistrationResponse>(
      this.apiUrl,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  updateStudent(
    id: number,
    data: StudentCreate
  ): Observable<Student> {

    return this.http.put<Student>(
      `${this.apiUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  patchStudent(
    id: number,
    data: Partial<StudentCreate>
  ): Observable<Student> {

    return this.http.patch<Student>(
      `${this.apiUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  deleteStudent(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  private handleError = (
    error: HttpErrorResponse | TimeoutError
  ): Observable<never> => {

    console.error('Student API Error:', error);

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
  };
}
