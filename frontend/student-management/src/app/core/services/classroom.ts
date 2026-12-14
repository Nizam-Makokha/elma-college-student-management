
import { Injectable, inject } from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse,
  HttpParams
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
  ClassGroup,
  ClassGroupCreate,
  ClassGroupUpdate,
  TimetableSession,
  TimetableSessionCreate,
  TimetableSessionUpdate,
  ClassAssignmentResponse
} from './models/classroom.model';


@Injectable({
  providedIn: 'root'
})
export class ClassroomService {

  private http = inject(HttpClient);

  private baseUrl = 'http://127.0.0.1:8000/api/classrooms/';


  // ==========================================
  // CLASS MANAGEMENT
  // ==========================================

  getClasses(): Observable<ClassGroup[]> {

    return this.http.get<ClassGroup[]>(
      `${this.baseUrl}classes/`
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  getClass(id: number): Observable<ClassGroup> {

    return this.http.get<ClassGroup>(
      `${this.baseUrl}classes/${id}/`
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  createClass(data: ClassGroupCreate): Observable<ClassGroup> {

    return this.http.post<ClassGroup>(
      `${this.baseUrl}classes/`,
      data
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  updateClass(
    id: number,
    data: ClassGroupUpdate
  ): Observable<ClassGroup> {

    return this.http.patch<ClassGroup>(
      `${this.baseUrl}classes/${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  deleteClass(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.baseUrl}classes/${id}/`
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  // ==========================================
  // STUDENT CLASS ASSIGNMENT
  // ==========================================

  assignStudentToClass(
    enrollmentId: number,
    classGroupId: number
  ): Observable<ClassAssignmentResponse> {

    return this.http.post<ClassAssignmentResponse>(
      `${this.baseUrl}enrollments/${enrollmentId}/assign-class/`,
      {
        class_group: classGroupId
      }
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  // ==========================================
  // TIMETABLE MANAGEMENT
  // ==========================================

  getSessions(
    classGroupId?: number,
    day?: string
  ): Observable<TimetableSession[]> {

    let params = new HttpParams();

    if (classGroupId) {
      params = params.set('class_group', classGroupId);
    }

    if (day) {
      params = params.set('day', day);
    }

    return this.http.get<TimetableSession[]>(
      `${this.baseUrl}sessions/`,
      { params }
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  getSession(id: number): Observable<TimetableSession> {

    return this.http.get<TimetableSession>(
      `${this.baseUrl}sessions/${id}/`
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  createSession(
    data: TimetableSessionCreate
  ): Observable<TimetableSession> {

    return this.http.post<TimetableSession>(
      `${this.baseUrl}sessions/`,
      data
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  updateSession(
    id: number,
    data: TimetableSessionUpdate
  ): Observable<TimetableSession> {

    return this.http.patch<TimetableSession>(
      `${this.baseUrl}sessions/${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  deleteSession(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.baseUrl}sessions/${id}/`
    ).pipe(
      timeout(10000),
      catchError(error => this.handleError(error))
    );
  }


  // ==========================================
  // ERROR HANDLING
  // ==========================================

  private handleError(
    error: HttpErrorResponse | TimeoutError
  ) {

    console.error('Classroom API Error:', error);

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
