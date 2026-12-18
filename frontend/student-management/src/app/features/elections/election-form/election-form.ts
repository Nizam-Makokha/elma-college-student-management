
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

interface ElectionFormData {
  title: string;
  description: string;
  academic_year: string;
  nomination_start: string;
  nomination_end: string;
  voting_start: string;
  voting_end: string;
}

@Component({
  selector: 'app-election-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './election-form.html',
  styleUrl: './election-form.css'
})
export class ElectionForm implements OnInit {

  private readonly apiUrl =
    'http://127.0.0.1:8000/api/elections/elections/';

  electionId: string | null = null;
  isEditMode = false;

  loading = false;
  submitting = false;

  successMessage = '';
  errorMessage = '';

  election: ElectionFormData = {
    title: '',
    description: '',
    academic_year: '',
    nomination_start: '',
    nomination_end: '',
    voting_start: '',
    voting_end: ''
  };

  constructor(
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.electionId = this.route.snapshot.paramMap.get('id');

    if (this.electionId) {
      this.isEditMode = true;
      this.loadElection();
    }
  }

  get headers(): HttpHeaders {
    const token = sessionStorage.getItem('college.access');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  loadElection(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<any>(
      `${this.apiUrl}${this.electionId}/`,
      { headers: this.headers }
    ).subscribe({
      next: (response) => {
        this.election = {
          title: response.title ?? '',
          description: response.description ?? '',
          academic_year: response.academic_year ?? '',
          nomination_start: this.toLocalDateTime(
            response.nomination_start
          ),
          nomination_end: this.toLocalDateTime(
            response.nomination_end
          ),
          voting_start: this.toLocalDateTime(
            response.voting_start
          ),
          voting_end: this.toLocalDateTime(
            response.voting_end
          )
        };

        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage =
          error.error?.detail ||
          'Unable to load election details.';
      }
    });
  }

  private toLocalDateTime(value: string | null): string {
    if (!value) {
      return '';
    }

    const date = new Date(value);

    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
      .toISOString()
      .slice(0, 16);
  }

  validateDates(): boolean {

    const nominationStart =
      new Date(this.election.nomination_start).getTime();

    const nominationEnd =
      new Date(this.election.nomination_end).getTime();

    const votingStart =
      new Date(this.election.voting_start).getTime();

    const votingEnd =
      new Date(this.election.voting_end).getTime();

    if (
      !Number.isFinite(nominationStart) ||
      !Number.isFinite(nominationEnd) ||
      !Number.isFinite(votingStart) ||
      !Number.isFinite(votingEnd)
    ) {
      this.errorMessage = 'Please provide all election dates.';
      return false;
    }

    if (nominationEnd <= nominationStart) {
      this.errorMessage =
        'Nomination closing must be after nomination opening.';
      return false;
    }

    if (votingStart < nominationEnd) {
      this.errorMessage =
        'Voting cannot start before nominations close.';
      return false;
    }

    if (votingEnd <= votingStart) {
      this.errorMessage =
        'Voting closing must be after voting opening.';
      return false;
    }

    return true;
  }

  onSubmit(): void {

    this.successMessage = '';
    this.errorMessage = '';

    if (!this.election.title.trim()) {
      this.errorMessage = 'Election title is required.';
      return;
    }

    if (!this.election.academic_year.trim()) {
      this.errorMessage = 'Academic year is required.';
      return;
    }

    if (!this.validateDates()) {
      return;
    }

    const payload = {
      title: this.election.title.trim(),
      description: this.election.description.trim(),
      academic_year: this.election.academic_year.trim(),
      nomination_start: new Date(
        this.election.nomination_start
      ).toISOString(),
      nomination_end: new Date(
        this.election.nomination_end
      ).toISOString(),
      voting_start: new Date(
        this.election.voting_start
      ).toISOString(),
      voting_end: new Date(
        this.election.voting_end
      ).toISOString()
    };

    this.submitting = true;

    const request = this.isEditMode
      ? this.http.put(
          `${this.apiUrl}${this.electionId}/`,
          payload,
          { headers: this.headers }
        )
      : this.http.post(
          this.apiUrl,
          payload,
          { headers: this.headers }
        );

    request.subscribe({
      next: () => {
        this.submitting = false;

        this.successMessage = this.isEditMode
          ? 'Election updated successfully!'
          : 'Election created successfully!';

        setTimeout(() => {
          this.router.navigate(['/elections']);
        }, 1200);
      },

      error: (error) => {
        this.submitting = false;

        if (error.status === 400 && error.error) {
          this.errorMessage = this.formatValidationErrors(
            error.error
          );
        } else {
          this.errorMessage =
            error.error?.detail ||
            error.error?.message ||
            'Something went wrong. Please try again.';
        }
      }
    });
  }

  private formatValidationErrors(errors: any): string {
    if (typeof errors === 'string') {
      return errors;
    }

    return Object.entries(errors)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join(', ')
          : String(messages);

        return `${field.replaceAll('_', ' ')}: ${message}`;
      })
      .join(' | ');
  }

  cancel(): void {
    this.router.navigate(['/elections']);
  }

}
