import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';

interface Election {
  id: number;
  title: string;
  status: string;
}

interface ElectionPosition {
  id: number;
  title: string;
  description: string;
  is_active: boolean;
}

interface Candidate {
  id: number;
  election: number;
  position: number;
  position_title: string;
  student_name: string;
  admission_number: string;
  manifesto: string;
  status: string;
}

interface VoterEligibility {
  election_id: number;
  election_title: string;
  is_registered: boolean;
  is_eligible: boolean;
  has_voted: boolean;
  can_vote_now: boolean;
  election_status: string;
}

interface VoteSelection {
  position: number;
  candidate: number | null;
}

@Component({
  selector: 'app-student-voting',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-voting.html',
  styleUrls: ['./student-voting.css']
})
export class StudentVoting implements OnInit {
  private http = inject(HttpClient);
  private api = 'http://127.0.0.1:8000/api/elections';

  elections: Election[] = [];
  positions: ElectionPosition[] = [];
  candidates: Candidate[] = [];

  selectedElection = '';
  eligibility: VoterEligibility | null = null;
  selections: VoteSelection[] = [];

  loading = false;
  submitting = false;
  errorMessage = '';
  successMessage = '';
  confirmationVisible = false;

  ngOnInit(): void {
    this.loadElections();
  }

  loadElections(): void {
    this.loading = true;

    this.http.get<Election[]>(`${this.api}/`).subscribe({
      next: (response: any) => {
        const data = Array.isArray(response)
          ? response
          : response.results ?? [];

        this.elections = data.filter(
          (election: Election) => election.status === 'VOTING_OPEN'
        );

        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load available elections.';
        this.loading = false;
      }
    });
  }

  selectElection(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.eligibility = null;
    this.positions = [];
    this.candidates = [];
    this.selections = [];

    if (!this.selectedElection) {
      return;
    }

    this.checkEligibility();
    this.loadPositions();
    this.loadApprovedCandidates();
  }

  checkEligibility(): void {
    this.http.get<VoterEligibility>(
      `${this.api}/${this.selectedElection}/eligibility/`
    ).subscribe({
      next: response => {
        this.eligibility = response;
      },
      error: (error) => {
        this.errorMessage =
          error.error?.detail ||
          error.error?.error ||
          'Unable to verify your voting eligibility.';
      }
    });
  }

  loadPositions(): void {
    const params = new HttpParams()
      .set('election', this.selectedElection);

    this.http.get<ElectionPosition[]>(
      `${this.api}/positions/`,
      { params }
    ).subscribe({
      next: (response: any) => {
        const data = Array.isArray(response)
          ? response
          : response.results ?? [];

        this.positions = data.filter(
          (position: ElectionPosition) => position.is_active
        );

        this.selections = this.positions.map(position => ({
          position: position.id,
          candidate: null
        }));
      },
      error: () => {
        this.errorMessage = 'Unable to load election positions.';
      }
    });
  }

  loadApprovedCandidates(): void {
    const params = new HttpParams()
      .set('election', this.selectedElection)
      .set('status', 'APPROVED');

    this.http.get<Candidate[]>(
      `${this.api}/applications/`,
      { params }
    ).subscribe({
      next: (response: any) => {
        this.candidates = Array.isArray(response)
          ? response
          : response.results ?? [];
      },
      error: () => {
        this.errorMessage = 'Unable to load approved candidates.';
      }
    });
  }

  candidatesForPosition(positionId: number): Candidate[] {
    return this.candidates.filter(
      candidate =>
        candidate.position === positionId &&
        candidate.status === 'APPROVED'
    );
  }

  selectCandidate(positionId: number, candidateId: number): void {
    const selection = this.selections.find(
      item => item.position === positionId
    );

    if (selection) {
      selection.candidate = candidateId;
    }
  }

  openConfirmation(): void {
    this.errorMessage = '';

    if (!this.eligibility?.can_vote_now) {
      this.errorMessage = 'You are not currently eligible to vote.';
      return;
    }

    const incomplete = this.selections.some(
      selection => selection.candidate === null
    );

    if (this.selections.length === 0 || incomplete) {
      this.errorMessage =
        'Please select one candidate for every active position.';
      return;
    }

    this.confirmationVisible = true;
  }

  cancelConfirmation(): void {
    this.confirmationVisible = false;
  }

  castVote(): void {
    if (!this.selectedElection || !this.eligibility?.can_vote_now) {
      this.errorMessage = 'You are not eligible to cast a vote.';
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.confirmationVisible = false;

    const payload = {
      votes: this.selections.map(selection => ({
        position: selection.position,
        candidate: selection.candidate
      }))
    };

    this.http.post(
      `${this.api}/${this.selectedElection}/cast-vote/`,
      payload
    ).subscribe({
      next: () => {
        this.successMessage =
          'Your vote has been submitted successfully. Thank you for participating.';
        this.submitting = false;
        this.checkEligibility();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.detail ||
          error.error?.error ||
          'Your vote could not be submitted. Please try again.';
        this.submitting = false;
      }
    });
  }
}