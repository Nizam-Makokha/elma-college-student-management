
from django.urls import path

from .views import (
    ExaminationListCreateView,
    ExaminationDetailView,
    GradingScaleListCreateView,
    GradingScaleDetailView,
    ExaminationResultListCreateView,
    ExaminationResultDetailView,
    PublishExaminationResultsView,
    ExaminationStatusUpdateView,
)


urlpatterns = [

    # Examinations
    path(
        'examinations/',
        ExaminationListCreateView.as_view(),
        name='examination-list-create'
    ),

    path(
        'examinations/<int:pk>/',
        ExaminationDetailView.as_view(),
        name='examination-detail'
    ),

    # Grading scales
    path(
        'grading-scales/',
        GradingScaleListCreateView.as_view(),
        name='grading-scale-list-create'
    ),

    path(
        'grading-scales/<int:pk>/',
        GradingScaleDetailView.as_view(),
        name='grading-scale-detail'
    ),

    # Examination results
    path(
        'results/',
        ExaminationResultListCreateView.as_view(),
        name='examination-result-list-create'
    ),

    path(
        'results/<int:pk>/',
        ExaminationResultDetailView.as_view(),
        name='examination-result-detail'
    ),

    # Publish results
    path(
        'examinations/<int:pk>/publish/',
        PublishExaminationResultsView.as_view(),
        name='publish-examination-results'
    ),
    
    path(
    'examinations/<int:pk>/status/',
    ExaminationStatusUpdateView.as_view(),
    name='examination-status-update'
),

]
