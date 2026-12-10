
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

import {
  FeeInvoice,
  CreateInvoice,
  Payment,
  CreatePayment
} from './models/finance.model';


@Injectable({
  providedIn: 'root'
})
export class FinanceService {

  private http = inject(HttpClient);

  private invoiceUrl = 'http://127.0.0.1:8000/api/finance/invoices/';
  private paymentUrl = 'http://127.0.0.1:8000/api/finance/payments/';


  // ==============================
  // INVOICE METHODS
  // ==============================

  getInvoices(): Observable<FeeInvoice[]> {
    return this.http.get<FeeInvoice[]>(this.invoiceUrl).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  getInvoice(id: number): Observable<FeeInvoice> {
    return this.http.get<FeeInvoice>(`${this.invoiceUrl}${id}/`).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  createInvoice(invoice: CreateInvoice): Observable<FeeInvoice> {
    return this.http.post<FeeInvoice>(this.invoiceUrl, invoice).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  cancelInvoice(id: number): Observable<FeeInvoice> {
    return this.http.post<FeeInvoice>(
      `${this.invoiceUrl}${id}/cancel/`,
      {}
    ).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // ==============================
  // PAYMENT METHODS
  // ==============================

  getPayments(): Observable<Payment[]> {
    return this.http.get<Payment[]>(this.paymentUrl).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }

  getPayment(id: number): Observable<Payment> {
    return this.http.get<Payment>(`${this.paymentUrl}${id}/`).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  } 


  recordPayment(payment: CreatePayment): Observable<Payment> {
    return this.http.post<Payment>(this.paymentUrl, payment).pipe(
      timeout(10000),
      catchError(this.handleError)
    );
  }


  // ==============================
  // ERROR HANDLING
  // ==============================

  private handleError(error: HttpErrorResponse | TimeoutError) {

    console.error('Finance API Error:', error);

    if (error instanceof TimeoutError) {
      return throwError(() => new Error(
        'The finance request timed out. Please try again.'
      ));
    }

    if (error instanceof HttpErrorResponse) {

      if (error.status === 0) {
        return throwError(() => new Error(
          'Unable to connect to the server. Check that Django is running.'
        ));
      }

      if (error.status === 400) {
        return throwError(() => new Error(
          'Invalid finance information. Please check your entries.'
        ));
      }

      if (error.status === 401) {
        return throwError(() => new Error(
          'Your session has expired. Please log in again.'
        ));
      }

      if (error.status === 403) {
        return throwError(() => new Error(
          'You do not have permission to perform this finance action.'
        ));
      }

      return throwError(() => new Error(
        error.error?.detail || 'A finance request failed. Please try again.'
      ));
    }

    return throwError(() => new Error(
      'An unexpected finance error occurred.'
    ));
  }

}
