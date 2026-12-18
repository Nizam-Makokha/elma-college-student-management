
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Election {
  id: number;
  title: string;
  status: string;
  nomination_start?: string;
  nomination_end?: string;
}

interface ElectionPosition {
  id: number;
  election: number;
  title: string;
  description?: string;
  is_active: boolean;
  display_order: number;
}

interface CandidateApplication {
  id: number;
  election: number;
  position: number;
  status: string;
  manifesto: string;
}

interface ApiList<T> {
  results?: T[];
}

@Component({
  selector: 'app-candidate-applications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './- candidate-applications.html',
  styleUrl: './- candidate-applications.css'
})
export class CandidateApplications implements OnInit {

  private http = inject(HttpClient);

  private readonly API_URL = 'http://127.0.0.1:8000/api/elections';

  elections: Election[] = [];
  positions: ElectionPosition[] = [];

  selectedElection: number | null = null;
  selectedPosition: number | null = null;

  manifesto = '';

  loading = false;
  submitting = false;

  successMessage = '';
  errorMessage = '';

  ngOnInit(): void {
    this.loadElections();
  }

  // Extract lists from ordinary or paginated API responses
  private extractList<T>(response: T[] | ApiList<T>): T[] {
    if (Array.isArray(response)) {
      return response;
    }

    return response.results ?? [];
  }

  // Load elections accepting nominations
  loadElections(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<Election[] | ApiList<Election>>(
      `${this.API_URL}/elections/`
    ).subscribe({

      next: (response) => {

        const allElections = this.extractList(response);

        this.elections = allElections.filter(
          election => election.status === 'NOMINATIONS_OPEN'
        );

        this.loading = false;

        if (this.elections.length === 0) {
          this.errorMessage =
            'There are currently no elections accepting nominations.';
        }
      },

      error: (error) => {

        console.error('Error loading elections:', error);

        this.errorMessage =
          'Unable to load elections. Please try again.';

        this.loading = false;
      }
    });
  }

  // Load available positions
  loadPositions(): void {

    this.selectedPosition = null;
    this.positions = [];

    this.successMessage = '';
    this.errorMessage = '';

    if (!this.selectedElection) {
      return;
    }

    this.loading = true;

    this.http.get<ElectionPosition[] | ApiList<ElectionPosition>>(
      `${this.API_URL}/positions/`
    ).subscribe({

      next: (response) => {

        const allPositions = this.extractList(response);

        this.positions = allPositions
          .filter(position =>
            position.election === Number(this.selectedElection) &&
            position.is_active
          )
          .sort((a, b) => a.display_order - b.display_order);

        this.loading = false;

        if (this.positions.length === 0) {
          this.errorMessage =
            'No active positions are available for this election.';
        }
      },

      error: (error) => {

        console.error('Error loading positions:', error);

        this.errorMessage =
          'Unable to load election positions.';

        this.loading = false;
      }
    });
  }

  // Submit candidate application
  submitApplication(): void {

    this.successMessage = '';
    this.errorMessage = '';

    if (!this.selectedElection) {
      this.errorMessage = 'Please select an election.';
      return;
    }

    if (!this.selectedPosition) {
      this.errorMessage = 'Please select a position.';
      return;
    }

    if (!this.manifesto.trim()) {
      this.errorMessage = 'Please enter your manifesto.';
      return;
    }

    if (this.manifesto.trim().length < 20) {
      this.errorMessage =
        'Your manifesto must contain at least 20 characters.';
      return;
    }

    const application = {
      election: Number(this.selectedElection),
      position: Number(this.selectedPosition),
      manifesto: this.manifesto.trim()
    };

    this.submitting = true;

    this.http.post<CandidateApplication>(
      `${this.API_URL}/applications/`,
      application
    ).subscribe({

      next: (response) => {

        console.log('Application submitted:', response);

        this.successMessage =
          'Your candidate application has been submitted successfully!';

        this.manifesto = '';
        this.selectedPosition = null;
        this.submitting = false;
      },

      error: (error) => {

        console.error('Application submission failed:', error);

        if (error.status === 400) {

          const data = error.error;

          if (typeof data === 'string') {
            this.errorMessage = data;
          } else if (data?.detail) {
            this.errorMessage = data.detail;
          } else if (data?.non_field_errors?.length) {
            this.errorMessage = data.non_field_errors[0];
          } else {
            this.errorMessage =
              'You may already have an application for this election, or some submitted information is invalid.';
          }

        } else if (error.status === 403) {

          this.errorMessage =
            'You are not eligible to submit a candidate application.';

        } else {

          this.errorMessage =
            'Something went wrong while submitting your application. Please try again.';
        }

        this.submitting = false;
      }
    });
  }

  // Clear messages when changing selections
  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }

}
