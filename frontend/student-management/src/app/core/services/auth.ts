
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, finalize, shareReplay, throwError,BehaviorSubject } from 'rxjs';
import { AuthUser, LoginRequest, LoginResponse } from './models/auth.model';

interface TokenRefreshResponse {
  access: string;
  refresh?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/accounts/';

  private accessKey = 'college.access';
  private refreshKey = 'college.refresh';

  private refreshRequest: Observable<TokenRefreshResponse> | null = null;
  private currentUserSubject = new BehaviorSubject<AuthUser | null>(null);

  get currentUser$(): Observable<AuthUser | null> {
    return this.currentUserSubject.asObservable();
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}login/`,
      credentials
    ).pipe(
     tap(response => {
  sessionStorage.setItem(this.accessKey, response.access);
  sessionStorage.setItem(this.refreshKey, response.refresh);

  this.currentUserSubject.next(response.user);
    })
    );
  }

  getCurrentUser(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.apiUrl}me/`).pipe(
      tap(user => {
        this.currentUserSubject.next(user);
      })
    );
  }

  getAccessToken(): string | null {
    return sessionStorage.getItem(this.accessKey);
  }

  getRefreshToken(): string | null {
    return sessionStorage.getItem(this.refreshKey);
  }

  refreshAccessToken(): Observable<TokenRefreshResponse> {
    if (this.refreshRequest) {
      return this.refreshRequest;
    }

    const refresh = this.getRefreshToken();

    if (!refresh) {
      return throwError(() => new Error('No refresh token available.'));
    }

    const request = this.http.post<TokenRefreshResponse>(
      `${this.apiUrl}token/refresh/`,
      { refresh }
    ).pipe(
      tap(response => {
        sessionStorage.setItem(this.accessKey, response.access);

        if (response.refresh) {
          sessionStorage.setItem(this.refreshKey, response.refresh);
        }
      }),
      finalize(() => {
        this.refreshRequest = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );

    this.refreshRequest = request;

    return request;
  }

changePassword(data: {
  old_password: string;
  new_password: string;
}): Observable<{ message: string; must_change_password: boolean }> {
  return this.http.post<{
    message: string;
    must_change_password: boolean;
  }>(`${this.apiUrl}change-password/`, data);
}

  isLoggedIn(): boolean {
    return !!this.getAccessToken();
  }

  logout(): void {
    sessionStorage.removeItem(this.accessKey);
    sessionStorage.removeItem(this.refreshKey);
    this.currentUserSubject.next(null);
  }
}
