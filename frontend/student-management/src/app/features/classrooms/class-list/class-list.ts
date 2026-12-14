
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { ClassroomService } from '../../../core/services/classroom';
import { ClassGroup } from '../../../core/services/models/classroom.model';

@Component({
  selector: 'app-class-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './class-list.html',
  styleUrl: './class-list.css'
})
export class ClassList implements OnInit {

  private classroomService = inject(ClassroomService);

  classes: ClassGroup[] = [];
  loading = false;
  errorMessage = '';

  searchTerm = '';
  selectedStatus = 'all';

  ngOnInit(): void {
    this.loadClasses();
  }

  loadClasses(): void {
    this.loading = true;
    this.errorMessage = '';

    this.classroomService.getClasses().subscribe({
      next: (data) => {
        this.classes = data;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = error.message || 'Unable to load classes.';
        this.loading = false;
      }
    });
  }

  get filteredClasses(): ClassGroup[] {
    return this.classes.filter(classGroup => {

      const search = this.searchTerm.toLowerCase().trim();

      const matchesSearch =
        classGroup.name.toLowerCase().includes(search) ||
        classGroup.code.toLowerCase().includes(search) ||
        classGroup.course_name.toLowerCase().includes(search) ||
        classGroup.course_code.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'all' ||
        classGroup.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  get activeClasses(): number {
    return this.classes.filter(item => item.status === 'active').length;
  }

  get totalStudents(): number {
    return this.classes.reduce(
      (total, item) => total + item.enrolled_count,
      0
    );
  }

  get availablePlaces(): number {
    return this.classes
      .filter(item => item.status === 'active')
      .reduce(
        (total, item) => total + Math.max(0, item.capacity - item.enrolled_count),
        0
      );
  }

  refresh(): void {
    this.loadClasses();
  }
}
