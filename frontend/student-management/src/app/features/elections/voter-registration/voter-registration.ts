
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface Election {
  id: number;
  title: string;
  status: string;
}

interface TurnoutResponse {
  election_id: number;
  total_registered: number;
  eligible_voters: number;
  votes_cast: number;
  turnout_percentage: number;
}

interface RegistrationResponse {
  message: string;
  election_id: number;
  eligible_voters: number;
  new_registrations: number;
  marked_ineligible: number;
}

@Component({
  selector: 'app-voter-registration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './voter-registration.html',
  styleUrl: './voter-registration.css'
})
export class VoterRegistration implements OnInit {

  private http = inject(HttpClient);

  // Django Elections API
  private readonly API_URL =
    'http://127.0.0.1:8000/api/elections/elections';

  elections: Election[] = [];

  selectedElectionId: number | null = null;

  electionTitle = '';
  electionStatus = '';

  totalRegistered = 0;
  eligibleVoters = 0;
  votesCast = 0;
  turnoutPercentage = 0;

  newRegistrations = 0;
  markedIneligible = 0;

  loading = false;
  loadingElections = false;

  successMessage = '';
  errorMessage = '';
searchTerm: any;
filteredVoters: any;

  ngOnInit(): void {
    this.loadElections();
  }

  // ----------------------------------------
  // LOAD AVAILABLE ELECTIONS
  // ----------------------------------------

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

          const currentElection = this.elections.find(
            election =>
              election.status !== 'CANCELLED' &&
              election.status !== 'RESULTS_PUBLISHED'
          );

          const election = currentElection || this.elections[0];

          this.selectedElectionId = election.id;

          this.onElectionChange();

        } else {

          this.errorMessage = 'No elections are currently available.';
        }
      },

      error: (error: HttpErrorResponse) => {

        this.loadingElections = false;
        this.handleError(error);
      }
    });
  }

  // ----------------------------------------
  // ELECTION SELECTION
  // ----------------------------------------

  onElectionChange(): void {

    if (!this.selectedElectionId) {
      return;
    }

    const election = this.elections.find(
      item => item.id === Number(this.selectedElectionId)
    );

    if (!election) {
      return;
    }

    this.electionTitle = election.title;
    this.electionStatus = election.status;

    this.successMessage = '';
    this.errorMessage = '';

    this.newRegistrations = 0;
    this.markedIneligible = 0;

    this.loadRegistrationStatistics();
  }

  // ----------------------------------------
  // LOAD REGISTRATION STATISTICS
  // ----------------------------------------

  loadRegistrationStatistics(): void {

    if (!this.selectedElectionId) {
      return;
    }

    this.loading = true;

    this.http.get<TurnoutResponse>(
      `${this.API_URL}/${this.selectedElectionId}/turnout/`
    ).subscribe({

      next: (response) => {

        this.totalRegistered = response.total_registered;
        this.eligibleVoters = response.eligible_voters;
        this.votesCast = response.votes_cast;
        this.turnoutPercentage = response.turnout_percentage;

        this.loading = false;
      },

      error: (error: HttpErrorResponse) => {

        this.loading = false;
        this.handleError(error);
      }
    });
  }

  // ----------------------------------------
  // GENERATE / REFRESH VOTER REGISTER
  // ----------------------------------------

  registerVoters(): void {

    if (!this.selectedElectionId || this.loading) {
      return;
    }

    const confirmed = window.confirm(
      `Generate or refresh the voter register for ${this.electionTitle}?`
    );

    if (!confirmed) {
      return;
    }

    this.loading = true;
    this.successMessage = '';
    this.errorMessage = '';

    this.newRegistrations = 0;
    this.markedIneligible = 0;

    this.http.post<RegistrationResponse>(
      `${this.API_URL}/${this.selectedElectionId}/register-voters/`,
      {}
    ).subscribe({

      next: (response) => {

        this.newRegistrations = response.new_registrations;
        this.markedIneligible = response.marked_ineligible;

        this.successMessage = response.message;

        this.eligibleVoters = response.eligible_voters;

        // Reload authoritative statistics.
        this.loadRegistrationStatistics();
      },

      error: (error: HttpErrorResponse) => {

        this.loading = false;
        this.handleError(error);
      }
    });
  }

  // ----------------------------------------
  // REFRESH STATISTICS
  // ----------------------------------------

  refreshRegistration(): void {

    this.successMessage = '';
    this.errorMessage = '';

    this.loadRegistrationStatistics();
  }

  // ----------------------------------------
  // ERROR HANDLING
  // ----------------------------------------

  private handleError(error: HttpErrorResponse): void {

    if (error.status === 401) {

      this.errorMessage =
        'Your session has expired. Please log in again.';

    } else if (error.status === 403) {

      this.errorMessage =
        'You do not have permission to manage voter registration.';

    } else if (error.status === 404) {

      this.errorMessage =
        'The requested election or API endpoint was not found.';

    } else if (error.error?.detail) {

      this.errorMessage = error.error.detail;

    } else if (error.error?.error) {

      this.errorMessage = error.error.error;

    } else {

      this.errorMessage =
        'Something went wrong. Please try again.';
    }
  }
}
