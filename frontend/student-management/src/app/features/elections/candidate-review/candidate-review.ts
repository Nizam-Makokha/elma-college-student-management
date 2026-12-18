
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface CandidateApplication {
  id: number;
  election: number;
  election_title: string;
  position: number;
  position_title: string;
  student: number;
  student_name: string;
  admission_number: string;
  manifesto: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  submitted_at: string;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
}

@Component({
  selector: 'app-candidate-review',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './candidate-review.html',
  styleUrl: './candidate-review.css'
})
export class CandidateReview implements OnInit {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/elections/';

  applications: CandidateApplication[] = [];

  filteredApplications: CandidateApplication[] = [];

  selectedStatus = 'ALL';

  loading = false;
  processing = false;

  errorMessage = '';
  successMessage = '';

  showRejectModal = false;

  selectedApplication: CandidateApplication | null = null;

  rejectionReason = '';

  ngOnInit(): void {
    this.loadApplications();
  }

  // Load candidate applications
  loadApplications(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<any>(
      `${this.apiUrl}applications/`
    ).subscribe({
      next: (response) => {

        // Supports both ordinary and paginated DRF responses
        this.applications = Array.isArray(response)
          ? response
          : response.results || [];

        this.filterApplications();

        this.loading = false;
      },

      error: (error) => {
        this.loading = false;

        this.errorMessage =
          error.error?.detail ||
          'Unable to load candidate applications. Please try again.';
      }
    });
  }

  // Filter applications by status
  filterApplications(): void {

    if (this.selectedStatus === 'ALL') {
      this.filteredApplications = [...this.applications];
    } else {
      this.filteredApplications = this.applications.filter(
        application => application.status === this.selectedStatus
      );
    }
  }

  // Handle status selection
  onStatusChange(): void {
    this.filterApplications();
  }

  // Count applications by status
  get pendingCount(): number {
    return this.applications.filter(
      app => app.status === 'PENDING'
    ).length;
  }

  get approvedCount(): number {
    return this.applications.filter(
      app => app.status === 'APPROVED'
    ).length;
  }

  get rejectedCount(): number {
    return this.applications.filter(
      app => app.status === 'REJECTED'
    ).length;
  }

  // Approve candidate application
  approveApplication(application: CandidateApplication): void {

    if (this.processing) return;

    const confirmed = window.confirm(
      `Are you sure you want to approve ${application.student_name} for ${application.position_title}?`
    );

    if (!confirmed) return;

    this.processing = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.post(
      `${this.apiUrl}applications/${application.id}/review/`,
      {
        status: 'APPROVED'
      }
    ).subscribe({

      next: () => {
        this.processing = false;

        this.successMessage =
          `${application.student_name}'s application has been approved successfully.`;

        this.loadApplications();
      },

      error: (error) => {
        this.processing = false;

        this.errorMessage =
          error.error?.detail ||
          'Unable to approve this application.';
      }
    });
  }

  // Open rejection modal
  openRejectModal(application: CandidateApplication): void {
    this.selectedApplication = application;
    this.rejectionReason = '';
    this.showRejectModal = true;

    this.errorMessage = '';
    this.successMessage = '';
  }

  // Close rejection modal
  closeRejectModal(): void {
    if (this.processing) return;

    this.showRejectModal = false;
    this.selectedApplication = null;
    this.rejectionReason = '';
  }

  // Reject candidate application
  rejectApplication(): void {

    if (!this.selectedApplication || this.processing) return;

    const reason = this.rejectionReason.trim();

    if (!reason) {
      this.errorMessage = 'Please provide a rejection reason.';
      return;
    }

    this.processing = true;
    this.errorMessage = '';

    const application = this.selectedApplication;

    this.http.post(
      `${this.apiUrl}applications/${application.id}/review/`,
      {
        status: 'REJECTED',
        rejection_reason: reason
      }
    ).subscribe({

      next: () => {
        this.processing = false;
        this.showRejectModal = false;
        this.selectedApplication = null;
        this.rejectionReason = '';

        this.successMessage =
          `${application.student_name}'s application has been rejected.`;

        this.loadApplications();
      },

      error: (error) => {
        this.processing = false;

        this.errorMessage =
          error.error?.rejection_reason ||
          error.error?.detail ||
          'Unable to reject this application.';
      }
    });
  }

  // Refresh applications
  refreshApplications(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.loadApplications();
  }
}
