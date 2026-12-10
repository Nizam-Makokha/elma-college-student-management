
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './change-password.html',
  styleUrl: './change-password.css'
})
export class ChangePassword {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loading = false;
  successMessage = '';
  errorMessage = '';

  passwordForm = this.fb.nonNullable.group({
    old_password: ['', Validators.required],
    new_password: ['', [
      Validators.required,
      Validators.minLength(8)
    ]],
    confirm_password: ['', Validators.required]
  }, {
    validators: (control: AbstractControl): ValidationErrors | null => {
      const newPassword = control.get('new_password')?.value;
      const confirmPassword = control.get('confirm_password')?.value;

      return newPassword === confirmPassword
        ? null
        : { passwordMismatch: true };
    }
  });

  onSubmit(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const { old_password, new_password } =
      this.passwordForm.getRawValue();

    this.authService.changePassword({
      old_password,
      new_password
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.successMessage = response.message;

        // Django blacklists existing refresh tokens after password change.
        // Clear the old tokens and require a fresh login.
        this.authService.logout();

        this.router.navigate(['/login'], {
          state: { message: response.message }
        });
      },
      error: (error) => {
        this.loading = false;

        const details = error.error;

        if (details && typeof details === 'object') {
          this.errorMessage = Object.entries(details)
            .map(([field, messages]) =>
              `${field}: ${Array.isArray(messages)
                ? messages.join(' ')
                : messages}`
            )
            .join(' ');
        } else {
          this.errorMessage = 'Unable to change password. Please try again.';
        }
      }
    });
  }
}
