
from django.urls import path

from .views import (
    ElectionListCreateView,
    ElectionDetailView,
    ElectionPositionListCreateView,
    ElectionPositionDetailView,
    CandidateApplicationListCreateView,
    CandidateApplicationReviewView,
    ElectionLifecycleView,
    VoterRegistrationView,
    VoterEligibilityView,
    CastVoteView,
    ElectionTurnoutView,
    ElectionResultsView,
    ElectionAuditLogView,
)

urlpatterns = [
    # Elections
    path(
        '',
        ElectionListCreateView.as_view(),
        name='election-list-create'
    ),
    path(
        '<int:pk>/',
        ElectionDetailView.as_view(),
        name='election-detail'
    ),
    path(
        '<int:pk>/lifecycle/',
        ElectionLifecycleView.as_view(),
        name='election-lifecycle'
    ),

    # Election positions
    path(
        'positions/',
        ElectionPositionListCreateView.as_view(),
        name='election-position-list-create'
    ),
    path(
        'positions/<int:pk>/',
        ElectionPositionDetailView.as_view(),
        name='election-position-detail'
    ),

    # Candidate applications
    path(
        'applications/',
        CandidateApplicationListCreateView.as_view(),
        name='candidate-application-list-create'
    ),
    path(
        'applications/<int:pk>/review/',
        CandidateApplicationReviewView.as_view(),
        name='candidate-application-review'
    ),

    # Voter registration and eligibility
    path(
        '<int:pk>/register-voters/',
        VoterRegistrationView.as_view(),
        name='election-register-voters'
    ),
    path(
        '<int:pk>/eligibility/',
        VoterEligibilityView.as_view(),
        name='election-voter-eligibility'
    ),

    # Voting
    path(
        '<int:pk>/cast-vote/',
        CastVoteView.as_view(),
        name='election-cast-vote'
    ),

    # Turnout and results
    path(
        '<int:pk>/turnout/',
        ElectionTurnoutView.as_view(),
        name='election-turnout'
    ),
    path(
        '<int:pk>/results/',
        ElectionResultsView.as_view(),
        name='election-results'
    ),

    # Audit logs
    path(
        'audit-logs/',
        ElectionAuditLogView.as_view(),
        name='election-audit-logs'
    ),
    path(
        '<int:pk>/audit-logs/',
        ElectionAuditLogView.as_view(),
        name='election-specific-audit-logs'
    ),
]
