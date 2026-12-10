import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StudentService } from '../../../core/services/student';
import { Student } from '../../../core/services/models/student.model';
import { FormsModule } from '@angular/forms';


@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './student-list.html',
  styleUrl: './student-list.css'
})
export class StudentList implements OnInit {

  private studentService = inject(StudentService);

  students: Student[] = [];
  filteredStudents: Student[] = [];

  loading = true;
  errorMessage = '';
  searchTerm = '';

  ngOnInit(): void {
    this.loadStudents();
  }


loadStudents(): void {
  this.loading = true;
  this.errorMessage = '';

  console.log('Loading students from Django API...');

  this.studentService.getStudents().subscribe({
    next: (data) => {
      console.log('API data received:', data);

      this.students = data;
      this.filteredStudents = [...data];

      this.loading = false;

      console.log('Students array:', this.students.length);
      console.log('Filtered students:', this.filteredStudents.length);
      console.log('Loading state:', this.loading);
    },

    error: (error) => {
      console.error('Failed to load students:', error);

      this.errorMessage = error.message;
      this.loading = false;
    }
  });
}


searchStudents(): void {
  const term = this.searchTerm.trim().toLowerCase();

  // If search is empty, display all students
  if (!term) {
    this.filteredStudents = [...this.students];
    return;
  }

  // Filter students based on search term
  this.filteredStudents = this.students.filter(student =>
    (student.name || '').toLowerCase().includes(term) ||
    (student.admission_number || '').toLowerCase().includes(term) ||
    (student.email || '').toLowerCase().includes(term) ||
    (student.course || '').toLowerCase().includes(term)
  );
}

  deleteStudent(id: number): void {
    const confirmed = confirm(
      'Are you sure you want to delete this student?'
    );

    if (!confirmed) {
      return;
    }

    this.studentService.deleteStudent(id).subscribe({
      next: () => {
        this.loadStudents();
      },
      error: (error) => {
        alert('Unable to delete student: ' + error.message);
      }
    });
  }
}
