
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

interface ElectionPosition {
  id: number;
  title: string;
  description?: string;
  is_active: boolean;
}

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
  created_by_name?: string;
  positions: ElectionPosition[];
  created_at: string;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

@Component({
  selector: 'app-election-list',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './election-list.html',
  styleUrl: './election-list.css'
})
export class ElectionList implements OnInit {

  private readonly apiUrl =
    'http://127.0.0.1:8000/api/elections/';

  elections: Election[] = [];
  filteredElections: Election[] = [];

  searchTerm = '';
  selectedStatus = 'ALL';

  isLoading = false;
  errorMessage = '';

  // Pagination
  currentPage = 1;
  pageSize = 6;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadElections();
  }

  // ==========================================
  // LOAD ELECTIONS
  // ==========================================

  loadElections(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<PaginatedResponse<Election> | Election[]>(
      this.apiUrl
    ).subscribe({

      next: (response) => {

        if (Array.isArray(response)) {
          this.elections = response;
        } else {
          this.elections = response.results ?? [];
        }

        this.applyFilters();
        this.isLoading = false;
      },

      error: (error) => {

        console.error('Error loading elections:', error);

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : 'Unable to load elections. Please try again.';

        this.isLoading = false;
      }

    });
  }

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  applyFilters(): void {

    const search = this.searchTerm.toLowerCase().trim();

    this.filteredElections = this.elections.filter(election => {

      const matchesSearch =
        election.title.toLowerCase().includes(search) ||
        (election.academic_year || '').toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'ALL' ||
        election.status === this.selectedStatus;

      return matchesSearch && matchesStatus;

    });

    this.currentPage = 1;
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    this.applyFilters();
  }

  onStatusChange(value: string): void {
    this.selectedStatus = value;
    this.applyFilters();
  }

  // ==========================================
  // PAGINATION
  // ==========================================

  get totalPages(): number {
    return Math.ceil(this.filteredElections.length / this.pageSize);
  }

  get paginatedElections(): Election[] {

    const startIndex = (this.currentPage - 1) * this.pageSize;

    return this.filteredElections.slice(
      startIndex,
      startIndex + this.pageSize
    );
  }

  get startRecord(): number {
    return this.filteredElections.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get endRecord(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredElections.length
    );
  }

  changePage(page: number): void {

    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
  }

  get pageNumbers(): number[] {
    return Array.from(
      { length: this.totalPages },
      (_, index) => index + 1
    );
  }

  // ==========================================
  // STATUS DISPLAY
  // ==========================================

  getStatusLabel(status: string): string {

    const labels: Record<string, string> = {
      DRAFT: 'Draft',
      NOMINATIONS_OPEN: 'Nominations Open',
      NOMINATIONS_CLOSED: 'Nominations Closed',
      VOTING_OPEN: 'Voting Open',
      VOTING_CLOSED: 'Voting Closed',
      RESULTS_PUBLISHED: 'Results Published',
      CANCELLED: 'Cancelled'
    };

    return labels[status] || status.replace(/_/g, ' ');
  }

  getStatusClass(status: string): string {
    return status.toLowerCase().replace(/_/g, '-');
  }

  // ==========================================
  // REFRESH
  // ==========================================

  refreshElections(): void {
    this.loadElections();
  }

  get totalElections(): number {
  return this.elections.length;
}

get nominationsOpenCount(): number {
  return this.elections.filter(
    e => e.status === 'NOMINATIONS_OPEN'
  ).length;
}

get votingOpenCount(): number {
  return this.elections.filter(
    e => e.status === 'VOTING_OPEN'
  ).length;
}

get completedCount(): number {
  return this.elections.filter(
    e => e.status === 'RESULTS_PUBLISHED'
  ).length;
}

}
