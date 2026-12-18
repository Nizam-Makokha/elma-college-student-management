
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface Election {
  id: number;
  title: string;
  status: string;
}

interface ElectionCandidateResult {
  candidate_id: number;
  candidate_name: string;
  votes: number;
  percentage: number;
}

interface ElectionPositionResult {
  position_id: number;
  position_title: string;
  total_votes: number;
  candidates: ElectionCandidateResult[];
}

interface ElectionResultsResponse {
  election_id: number;
  election_title: string;
  status: string;
  positions: ElectionPositionResult[];
}

@Component({
  selector: 'app-election-results',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './election-results.html',
  styleUrl: './election-results.css'
})
export class ElectionResults implements OnInit {
  private http = inject(HttpClient);

  private readonly API_URL =
    'http://127.0.0.1:8000/api/elections/elections';

  elections: Election[] = [];
  selectedElectionId: number | null = null;

  results: ElectionResultsResponse | null = null;

  loadingElections = false;
  loadingResults = false;

  errorMessage = '';
  infoMessage = '';

  ngOnInit(): void {
    this.loadElections();
  }

  loadElections(): void {
    this.loadingElections = true;
    this.errorMessage = '';

    this.http.get<Election[] | { results: Election[] }>(
      `${this.API_URL}/`
    ).subscribe({
      next: (response) => {
        this.elections = Array.isArray(response)
          ? response
          : response.results;

        this.loadingElections = false;

        if (this.elections.length > 0) {
          const election = this.elections.find(
            item =>
              item.status === 'VOTING_CLOSED' ||
              item.status === 'RESULTS_PUBLISHED'
          );

          const selected = election || this.elections[0];

          this.selectedElectionId = selected.id;
          this.loadResults();
        } else {
          this.infoMessage = 'No elections are currently available.';
        }
      },
      error: (error: HttpErrorResponse) => {
        this.loadingElections = false;
        this.handleError(error);
      }
    });
  }

  onElectionChange(): void {
    this.results = null;
    this.errorMessage = '';
    this.infoMessage = '';

    this.loadResults();
  }

  loadResults(): void {
    if (!this.selectedElectionId) {
      return;
    }

    this.loadingResults = true;
    this.results = null;
    this.errorMessage = '';
    this.infoMessage = '';

    this.http.get<ElectionResultsResponse>(
      `${this.API_URL}/${this.selectedElectionId}/results/`
    ).subscribe({
      next: (response) => {
        this.results = response;
        this.loadingResults = false;
      },
      error: (error: HttpErrorResponse) => {
        this.loadingResults = false;

        if (error.status === 403) {
          this.infoMessage =
            'Election results are not yet available. Results will be accessible after voting closes.';
        } else {
          this.handleError(error);
        }
      }
    });
  }

  refreshResults(): void {
    this.loadResults();
  }

  getWinner(position: ElectionPositionResult):
    ElectionCandidateResult | null {

    if (!position.candidates || position.candidates.length === 0) {
      return null;
    }

    return [...position.candidates].sort(
      (a, b) => b.votes - a.votes
    )[0];
  }

  trackByPosition(
    index: number,
    position: ElectionPositionResult
  ): number {
    return position.position_id;
  }

  trackByCandidate(
    index: number,
    candidate: ElectionCandidateResult
  ): number {
    return candidate.candidate_id;
  }

  private handleError(error: HttpErrorResponse): void {
    if (error.status === 401) {
      this.errorMessage =
        'Your session has expired. Please log in again.';
    } else if (error.status === 404) {
      this.errorMessage =
        'The requested election or results endpoint was not found.';
    } else if (error.error?.detail) {
      this.errorMessage = error.error.detail;
    } else {
      this.errorMessage =
        'Unable to load election results. Please try again.';
    }
  }
}
