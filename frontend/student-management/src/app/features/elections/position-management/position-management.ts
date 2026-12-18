
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';

interface ElectionPosition {
  id: number;
  election: number;
  title: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
}

interface PositionPayload {
  election: number;
  title: string;
  description: string;
  display_order: number;
  is_active: boolean;
}

interface PaginatedResponse<T> {
  results: T[];
}

@Component({
  selector: 'app-position-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './position-management.html',
  styleUrl: './position-management.css'
})
export class PositionManagement implements OnInit {

  private readonly apiUrl = 'http://127.0.0.1:8000/api/elections/positions/';

  electionId!: number;

  positions: ElectionPosition[] = [];

  loading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  editingId: number | null = null;

  showForm = false;

  formData: PositionPayload = this.emptyForm();

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));

      if (!id || Number.isNaN(id)) {
        this.errorMessage = 'Invalid election ID.';
        return;
      }

      this.electionId = id;
      this.loadPositions();
    });
  }

  private emptyForm(): PositionPayload {
    return {
      election: 0,
      title: '',
      description: '',
      display_order: 1,
      is_active: true
    };
  }

  private getHeaders(): HttpHeaders {
    const token = sessionStorage.getItem('college.access');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  loadPositions(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<ElectionPosition[] | PaginatedResponse<ElectionPosition>>(
      this.apiUrl,
      { headers: this.getHeaders() }
    ).subscribe({
      next: response => {
        const data = Array.isArray(response)
          ? response
          : response.results;

        this.positions = data
          .filter(position => position.election === this.electionId)
          .sort((a, b) => a.display_order - b.display_order);

        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage =
          error.error?.detail ||
          'Unable to load election positions. Please try again.';
      }
    });
  }

  openAddForm(): void {
    this.editingId = null;
    this.formData = {
      ...this.emptyForm(),
      election: this.electionId,
      display_order: this.positions.length + 1
    };

    this.errorMessage = '';
    this.successMessage = '';
    this.showForm = true;
  }

  editPosition(position: ElectionPosition): void {
    this.editingId = position.id;

    this.formData = {
      election: position.election,
      title: position.title,
      description: position.description,
      display_order: position.display_order,
      is_active: position.is_active
    };

    this.errorMessage = '';
    this.successMessage = '';
    this.showForm = true;
  }

  savePosition(): void {
    if (this.saving) {
      return;
    }

    if (!this.formData.title.trim()) {
      this.errorMessage = 'Position title is required.';
      return;
    }

    if (
      !Number.isInteger(this.formData.display_order) ||
      this.formData.display_order < 1
    ) {
      this.errorMessage = 'Display order must be a positive whole number.';
      return;
    }

    const payload: PositionPayload = {
      ...this.formData,
      election: this.electionId,
      title: this.formData.title.trim(),
      description: this.formData.description.trim()
    };

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const request = this.editingId
      ? this.http.put(
          `${this.apiUrl}${this.editingId}/`,
          payload,
          { headers: this.getHeaders() }
        )
      : this.http.post(
          this.apiUrl,
          payload,
          { headers: this.getHeaders() }
        );

    request.subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;

        this.successMessage = this.editingId
          ? 'Position updated successfully.'
          : 'Position created successfully.';

        this.editingId = null;
        this.formData = this.emptyForm();

        this.loadPositions();
      },
      error: error => {
        this.saving = false;

        const backendErrors = error.error;

        this.errorMessage =
          backendErrors?.title?.[0] ||
          backendErrors?.detail ||
          backendErrors?.non_field_errors?.[0] ||
          'Unable to save position. Please try again.';
      }
    });
  }

  toggleStatus(position: ElectionPosition): void {
    if (this.saving) {
      return;
    }

    const payload: PositionPayload = {
      election: position.election,
      title: position.title,
      description: position.description,
      display_order: position.display_order,
      is_active: !position.is_active
    };

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.put(
      `${this.apiUrl}${position.id}/`,
      payload,
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.saving = false;
        this.successMessage = 'Position status updated successfully.';
        this.loadPositions();
      },
      error: error => {
        this.saving = false;
        this.errorMessage =
          error.error?.detail ||
          'Unable to update position status.';
      }
    });
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingId = null;
    this.errorMessage = '';
    this.formData = this.emptyForm();
  }

}
