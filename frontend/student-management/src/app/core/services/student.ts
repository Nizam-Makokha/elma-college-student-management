
import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

import {
  Student,
  StudentCreate
} from '../services/models/student.model';

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/students/';

  // GET: Retrieve all students
  getStudents(): Observable<Student[]> {
    console.log('Fetching students from:', this.apiUrl);

    return this.http.get<Student[]>(this.apiUrl).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // GET: Retrieve one student
  getStudent(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.apiUrl}${id}/`).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // POST: Register a student
  createStudent(data: StudentCreate): Observable<Student> {
    return this.http.post<Student>(this.apiUrl, data).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // PUT: Update student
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

  // PATCH: Partially update student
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

  // DELETE: Remove student
  deleteStudent(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  // Handle errors
  private handleError(error: HttpErrorResponse | TimeoutError) {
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
  }
}
