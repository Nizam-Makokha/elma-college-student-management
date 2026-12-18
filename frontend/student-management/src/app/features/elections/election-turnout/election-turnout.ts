
import {
  Component,
  OnInit,
  OnDestroy,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import {
  Subject,
  timer
} from 'rxjs';

import {
  switchMap,
  takeUntil
} from 'rxjs/operators';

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

@Component({
  selector: 'app-election-turnout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './election-turnout.html',
  styleUrl: './election-turnout.css'
})
export class ElectionTurnout implements OnInit, OnDestroy {
  private http = inject(HttpClient);

  private readonly API_URL =
    'http://127.0.0.1:8000/api/elections/elections';

  private pollingStop$ = new Subject<void>();
  private destroy$ = new Subject<void>();

  elections: Election[] = [];
  selectedElectionId: number | null = null;

  electionTitle = '';
  electionStatus = '';

  totalRegistered = 0;
  eligibleVoters = 0;
  votesCast = 0;
  turnoutPercentage = 0;

  loadingElections = false;
  loadingTurnout = false;

  errorMessage = '';
  lastUpdated: Date | null = null;

  ngOnInit(): void {
    this.loadElections();
  }

  ngOnDestroy(): void {
    this.pollingStop$.next();
    this.pollingStop$.complete();

    this.destroy$.next();
    this.destroy$.complete();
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
              item.status !== 'CANCELLED' &&
              item.status !== 'RESULTS_PUBLISHED'
          ) || this.elections[0];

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

    this.errorMessage = '';

    this.startTurnoutPolling();
  }

  startTurnoutPolling(): void {
    this.pollingStop$.next();

    this.loadingTurnout = true;

    timer(0, 15000).pipe(
      takeUntil(this.pollingStop$),
      takeUntil(this.destroy$),
      switchMap(() => {
        return this.http.get<TurnoutResponse>(
          `${this.API_URL}/${this.selectedElectionId}/turnout/`
        );
      })
    ).subscribe({
      next: (response) => {
        this.totalRegistered = response.total_registered;
        this.eligibleVoters = response.eligible_voters;
        this.votesCast = response.votes_cast;
        this.turnoutPercentage = response.turnout_percentage;

        this.lastUpdated = new Date();
        this.loadingTurnout = false;
        this.errorMessage = '';
      },
      error: (error: HttpErrorResponse) => {
        this.loadingTurnout = false;
        this.handleError(error);
      }
    });
  }

  refreshTurnout(): void {
    this.startTurnoutPolling();
  }

  get remainingVoters(): number {
    return Math.max(this.eligibleVoters - this.votesCast, 0);
  }

  private handleError(error: HttpErrorResponse): void {
    if (error.status === 401) {
      this.errorMessage =
        'Your session has expired. Please log in again.';
    } else if (error.status === 403) {
      this.errorMessage =
        'You do not have permission to view this election turnout.';
    } else if (error.status === 404) {
      this.errorMessage =
        'The requested election or turnout endpoint was not found.';
    } else if (error.error?.detail) {
      this.errorMessage = error.error.detail;
    } else {
      this.errorMessage =
        'Unable to load election turnout. Please try again.';
    }
  }
}
