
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
  Examination,
  ExaminationCreate,
  ExaminationResult,
  ExaminationResultCreate,
  GradingScale,
  GradingScaleCreate,
  ExaminationStatusUpdate,
  ExaminationPublishResponse,
  ExaminationStatusResponse
} from './models/examination.model';


@Injectable({
  providedIn: 'root'
})
export class ExaminationService {

  private http = inject(HttpClient);

  private examinationUrl =
    'http://127.0.0.1:8000/api/examinations/examinations/';

  private resultUrl =
    'http://127.0.0.1:8000/api/examinations/results/';

  private gradingScaleUrl =
    'http://127.0.0.1:8000/api/examinations/grading-scales/';


  // =====================================================
  // EXAMINATIONS
  // =====================================================

  getExaminations(): Observable<Examination[]> {

    return this.http.get<Examination[]>(
      this.examinationUrl
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  getExamination(id: number): Observable<Examination> {

    return this.http.get<Examination>(
      `${this.examinationUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  createExamination(
    data: ExaminationCreate
  ): Observable<Examination> {

    return this.http.post<Examination>(
      this.examinationUrl,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  updateExamination(
    id: number,
    data: ExaminationCreate
  ): Observable<Examination> {

    return this.http.put<Examination>(
      `${this.examinationUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  patchExamination(
    id: number,
    data: Partial<ExaminationCreate>
  ): Observable<Examination> {

    return this.http.patch<Examination>(
      `${this.examinationUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  deleteExamination(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.examinationUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // =====================================================
  // EXAMINATION STATUS
  // =====================================================

  updateExaminationStatus(
    id: number,
    data: ExaminationStatusUpdate
  ): Observable<ExaminationStatusResponse> {

    return this.http.patch<ExaminationStatusResponse>(
      `${this.examinationUrl}${id}/status/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // =====================================================
  // PUBLISH EXAMINATION RESULTS
  // =====================================================

  publishExamination(
    id: number
  ): Observable<ExaminationPublishResponse> {

    return this.http.post<ExaminationPublishResponse>(
      `${this.examinationUrl}${id}/publish/`,
      {}
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // =====================================================
  // EXAMINATION RESULTS
  // =====================================================

  getResults(): Observable<ExaminationResult[]> {

    return this.http.get<ExaminationResult[]>(
      this.resultUrl
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  getResult(id: number): Observable<ExaminationResult> {

    return this.http.get<ExaminationResult>(
      `${this.resultUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  recordResult(
    data: ExaminationResultCreate
  ): Observable<ExaminationResult> {

    return this.http.post<ExaminationResult>(
      this.resultUrl,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  updateResult(
    id: number,
    data: Partial<ExaminationResultCreate>
  ): Observable<ExaminationResult> {

    return this.http.patch<ExaminationResult>(
      `${this.resultUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  deleteResult(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.resultUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // =====================================================
  // GRADING SCALES
  // =====================================================

  getGradingScales(): Observable<GradingScale[]> {

    return this.http.get<GradingScale[]>(
      this.gradingScaleUrl
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  getGradingScale(id: number): Observable<GradingScale> {

    return this.http.get<GradingScale>(
      `${this.gradingScaleUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  createGradingScale(
    data: GradingScaleCreate
  ): Observable<GradingScale> {

    return this.http.post<GradingScale>(
      this.gradingScaleUrl,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  updateGradingScale(
    id: number,
    data: GradingScaleCreate
  ): Observable<GradingScale> {

    return this.http.put<GradingScale>(
      `${this.gradingScaleUrl}${id}/`,
      data
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  deleteGradingScale(id: number): Observable<void> {

    return this.http.delete<void>(
      `${this.gradingScaleUrl}${id}/`
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // =====================================================
  // CENTRALIZED ERROR HANDLING
  // =====================================================

  private handleError(
    error: HttpErrorResponse | TimeoutError
  ): Observable<never> {

    console.error('Examination API Error:', error);

    let message = 'An unexpected error occurred.';

    if (error instanceof TimeoutError) {

      message =
        'The request timed out. Please check your connection.';

    } else if (error instanceof HttpErrorResponse) {

      if (
        error.error &&
        typeof error.error === 'object'
      ) {

        message = JSON.stringify(error.error);

      } else {

        message = error.message;

      }

    }

    return throwError(() => new Error(message));
  }

}
