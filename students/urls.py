from django.urls import path

from .views import (
    StudentListCreateView,
    StudentDetailView,
    EnrollmentListCreateView,
    EnrollmentDetailView
)


urlpatterns = [

    # Students
    path(
        'students/',
        StudentListCreateView.as_view(),
        name='student-list-create'
    ),

    path(
        'students/<int:pk>/',
        StudentDetailView.as_view(),
        name='student-detail'
    ),

    # Enrollments
    path(
        'enrollments/',
        EnrollmentListCreateView.as_view(),
        name='enrollment-list-create'
    ),

    path(
        'enrollments/<int:pk>/',
        EnrollmentDetailView.as_view(),
        name='enrollment-detail'
    ),

]