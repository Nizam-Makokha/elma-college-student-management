import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';

interface Election {
  id: number;
  title: string;
  status: string;
  nomination_start: string;
  nomination_end: string;
  positions?: ElectionPosition[];
}

interface ElectionPosition {
  id: number;
  election: number;
  title: string;
  description: string;
  is_active: boolean;
}

interface CandidateApplication {
  id: number;
  election: number;
  election_title: string;
  position: number;
  position_title: string;
  manifesto: string;
  status: string;
  submitted_at: string;
  rejection_reason?: string;
}

@Component({
  selector: 'app-student-candidacy',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-candidacy.html',
  styleUrls: ['./student-candidacy.css']
})
export class StudentCandidacy implements OnInit {
  private http = inject(HttpClient);

  private api = 'http://127.0.0.1:8000/api/elections';

  elections: Election[] = [];
  positions: ElectionPosition[] = [];
  applications: CandidateApplication[] = [];

  selectedElection = '';
  selectedPosition = '';
  manifesto = '';

  loading = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadElections();
    this.loadApplications();
  }

  loadElections(): void {
    this.loading = true;

    this.http.get<Election[]>(`${this.api}/`).subscribe({
      next: (response: any) => {
        this.elections = Array.isArray(response)
          ? response
          : response.results ?? [];

        this.elections = this.elections.filter(
          election => election.status === 'NOMINATIONS_OPEN'
        );

        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load elections.';
        this.loading = false;
      }
    });
  }

  loadPositions(): void {
    this.positions = [];
    this.selectedPosition = '';

    if (!this.selectedElection) {
      return;
    }

    const params = new HttpParams()
      .set('election', this.selectedElection);

    this.http.get<ElectionPosition[]>(`${this.api}/positions/`, { params })
      .subscribe({
        next: (response: any) => {
          const data = Array.isArray(response)
            ? response
            : response.results ?? [];

          this.positions = data.filter(
            (position: ElectionPosition) => position.is_active
          );
        },
        error: () => {
          this.errorMessage = 'Unable to load election positions.';
        }
      });
  }

  loadApplications(): void {
    this.http.get<CandidateApplication[]>(`${this.api}/applications/`)
      .subscribe({
        next: (response: any) => {
          this.applications = Array.isArray(response)
            ? response
            : response.results ?? [];
        },
        error: () => {
          this.errorMessage = 'Unable to load your applications.';
        }
      });
  }

  submitApplication(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedElection || !this.selectedPosition ||
        !this.manifesto.trim()) {
      this.errorMessage = 'Select an election, position and enter your manifesto.';
      return;
    }

    if (this.manifesto.trim().length < 20) {
      this.errorMessage = 'Your manifesto must contain at least 20 characters.';
      return;
    }

    this.submitting = true;

    const payload = {
      election: Number(this.selectedElection),
      position: Number(this.selectedPosition),
      manifesto: this.manifesto.trim()
    };

    this.http.post(`${this.api}/applications/`, payload).subscribe({
      next: () => {
        this.successMessage = 'Your candidacy application was submitted successfully.';
        this.selectedPosition = '';
        this.selectedElection = '';
        this.manifesto = '';
        this.positions = [];
        this.submitting = false;
        this.loadApplications();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.detail ||
          error.error?.error ||
          error.error?.non_field_errors?.[0] ||
          'Unable to submit your application. Please try again.';
        this.submitting = false;
      }
    });
  }

  getStatusClass(status: string): string {
    return status.toLowerCase();
  }
}