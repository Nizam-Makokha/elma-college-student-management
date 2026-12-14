
from django.urls import path

from .views import (
    ClassGroupListCreateView,
    ClassGroupDetailView,
    TimetableSessionListCreateView,
    TimetableSessionDetailView,
    EnrollmentClassAssignmentView,
)

urlpatterns = [
    path(
        'classes/',
        ClassGroupListCreateView.as_view(),
        name='class-list-create'
    ),
    path(
        'classes/<int:pk>/',
        ClassGroupDetailView.as_view(),
        name='class-detail'
    ),
    path(
        'sessions/',
        TimetableSessionListCreateView.as_view(),
        name='session-list-create'
    ),
    path(
        'sessions/<int:pk>/',
        TimetableSessionDetailView.as_view(),
        name='session-detail'
    ),
    path(
        'enrollments/<int:enrollment_id>/assign-class/',
        EnrollmentClassAssignmentView.as_view(),
        name='enrollment-class-assignment'
    ),
]
