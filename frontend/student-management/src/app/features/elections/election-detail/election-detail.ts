
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

interface Election {
  id: number;
  title: string;
  description: string;
  academic_year: string;
  nomination_start: string;
  nomination_end: string;
  voting_start: string;
  voting_end: string;
  status: string;
  created_at?: string;
}

@Component({
  selector: 'app-election-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './election-detail.html',
  styleUrl: './election-detail.css'
})
export class ElectionDetail implements OnInit {

  private apiUrl = 'http://127.0.0.1:8000/api/elections/elections/';

  election: Election | null = null;

  loading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.errorMessage = 'Election ID was not provided.';
      return;
    }

    this.loadElection(id);
  }

  private getHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('college.access');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  loadElection(id: string): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Election>(
      `${this.apiUrl}${id}/`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (response) => {
        this.election = response;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading election:', error);

        this.errorMessage =
          error.status === 404
            ? 'The requested election could not be found.'
            : error.status === 401
              ? 'Your session has expired. Please log in again.'
              : 'Unable to load election details. Please try again.';

        this.loading = false;
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'DRAFT':
        return 'status-draft';

      case 'NOMINATIONS_OPEN':
        return 'status-open';

      case 'NOMINATIONS_CLOSED':
        return 'status-closed';

      case 'VOTING_OPEN':
        return 'status-voting';

      case 'VOTING_CLOSED':
        return 'status-closed';

      case 'RESULTS_PUBLISHED':
        return 'status-published';

      case 'CANCELLED':
        return 'status-cancelled';

      default:
        return 'status-default';
    }
  }

  formatStatus(status: string): string {
    return status.replace(/_/g, ' ');
  }

  goBack(): void {
    this.router.navigate(['/elections']);
  }

  editElection(): void {
    if (this.election) {
      this.router.navigate([
        '/elections',
        this.election.id,
        'edit'
      ]);
    }
  }

  managePositions(): void {
    if (this.election) {
      this.router.navigate([
        '/elections',
        this.election.id,
        'positions'
      ]);
    }
  }

  refresh(): void {
    if (this.election) {
      this.loadElection(String(this.election.id));
    }
  }

}
