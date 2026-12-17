
from django.db import transaction
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import (
    IsActiveAuthenticatedUser,
    IsCollegeAdministrator,
    is_college_admin,
    
)

from students.models import Enrollment

from accounts.models import UserProfile

from django.db.models import Count

from .serializers import ElectionAuditLogSerializer
    


from .models import (
    Election,
    ElectionPosition,
    CandidateApplication,
    ElectionAuditLog,
    ElectionVoter, 
    VoterParticipation,
    ElectionVote,
)

from .serializers import (
    ElectionSerializer,
    ElectionPositionSerializer,
    CandidateApplicationSerializer,
)


# --------------------------------------------------
# ELECTION ADMINISTRATOR PERMISSION
# --------------------------------------------------

class IsElectionAdministrator(permissions.BasePermission):
    """
    Allows college administrators and users explicitly
    granted the Django election-management permission.
    """

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        return (
            is_college_admin(user)
            or user.has_perm('elections.change_election')
        )


# --------------------------------------------------
# ELECTION LIST AND CREATE
# --------------------------------------------------

class ElectionListCreateView(generics.ListCreateAPIView):

    serializer_class = ElectionSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    def get_queryset(self):
        return Election.objects.prefetch_related(
            'positions'
        ).select_related('created_by')

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsElectionAdministrator()]

        return [permission() for permission in self.permission_classes]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


# --------------------------------------------------
# ELECTION DETAIL AND UPDATE
# --------------------------------------------------

class ElectionDetailView(generics.RetrieveUpdateAPIView):

    serializer_class = ElectionSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    def get_queryset(self):
        return Election.objects.prefetch_related(
            'positions'
        ).select_related('created_by')

    def get_permissions(self):

        if self.request.method in ['PUT', 'PATCH']:
            return [IsElectionAdministrator()]

        return [permission() for permission in self.permission_classes]


# --------------------------------------------------
# ELECTION POSITION LIST AND CREATE
# --------------------------------------------------

class ElectionPositionListCreateView(generics.ListCreateAPIView):

    serializer_class = ElectionPositionSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    def get_queryset(self):

        queryset = ElectionPosition.objects.select_related(
            'election'
        )

        election_id = self.request.query_params.get('election')

        if election_id:
            queryset = queryset.filter(election_id=election_id)

        return queryset

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsElectionAdministrator()]

        return [permission() for permission in self.permission_classes]


# --------------------------------------------------
# ELECTION POSITION DETAIL AND UPDATE
# --------------------------------------------------

class ElectionPositionDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = ElectionPositionSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    queryset = ElectionPosition.objects.select_related('election')

    def get_permissions(self):

        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsElectionAdministrator()]

        return [permission() for permission in self.permission_classes]


# --------------------------------------------------
# CANDIDATE APPLICATIONS
# --------------------------------------------------

class CandidateApplicationListCreateView(generics.ListCreateAPIView):

    serializer_class = CandidateApplicationSerializer
    permission_classes = [IsActiveAuthenticatedUser]

    def get_queryset(self):

        queryset = CandidateApplication.objects.select_related(
            'election',
            'position',
            'student',
            'reviewed_by',
        )

        user = self.request.user

        if is_college_admin(user) or user.has_perm(
            'elections.change_candidateapplication'
        ):
            return queryset

        profile = getattr(user, 'profile', None)

        if not profile or profile.role != 'STUDENT':
            return queryset.none()

        if not profile.student_id:
            return queryset.none()

        return queryset.filter(student_id=profile.student_id)

    def perform_create(self, serializer):

        user = self.request.user
        profile = getattr(user, 'profile', None)

        if (
            not profile
            or profile.role != 'STUDENT'
            or not profile.student_id
        ):
            raise ValidationError(
                'Only registered student accounts can apply as candidates.'
            )

        student_id = profile.student_id

        election = serializer.validated_data['election']

        # A candidate must have an active enrollment.
        is_enrolled = Enrollment.objects.filter(
            student_id=student_id,
            status='active',
        ).exists()

        if not is_enrolled:
            raise ValidationError(
                'You must have an active enrollment to contest.'
            )

        if election.status != Election.Status.NOMINATIONS_OPEN:
            raise ValidationError(
                'Candidate applications are currently closed.'
            )

        serializer.save(student_id=student_id)


# --------------------------------------------------
# CANDIDATE APPLICATION REVIEW
# --------------------------------------------------

class CandidateApplicationReviewView(APIView):

    permission_classes = [IsElectionAdministrator]

    @transaction.atomic
    def post(self, request, pk):

        try:
            application = CandidateApplication.objects.select_for_update().get(
                pk=pk
            )
        except CandidateApplication.DoesNotExist:
            return Response(
                {'detail': 'Candidate application not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if application.status != CandidateApplication.Status.PENDING:
            return Response(
                {'detail': 'This application has already been reviewed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        decision = request.data.get('status')

        if decision not in [
            CandidateApplication.Status.APPROVED,
            CandidateApplication.Status.REJECTED,
        ]:
            return Response(
                {
                    'detail':
                    'Status must be APPROVED or REJECTED.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        rejection_reason = request.data.get(
            'rejection_reason',
            ''
        )

        if (
            decision == CandidateApplication.Status.REJECTED
            and not rejection_reason.strip()
        ):
            return Response(
                {
                    'rejection_reason':
                    'A reason is required when rejecting an application.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        application.status = decision
        application.reviewed_by = request.user
        application.reviewed_at = timezone.now()
        application.rejection_reason = (
            rejection_reason if decision == 'REJECTED' else ''
        )

        application.save(
            update_fields=[
                'status',
                'reviewed_by',
                'reviewed_at',
                'rejection_reason',
            ]
        )

        return Response(
            {
                'message': 'Candidate application reviewed successfully.',
                'application': CandidateApplicationSerializer(
                    application
                ).data,
            },
            status=status.HTTP_200_OK
        )
        
        
        #election life cycle management
    
class ElectionLifecycleView(APIView):
    permission_classes = [IsElectionAdministrator]

    ALLOWED_TRANSITIONS = {
        'DRAFT': ['NOMINATIONS_OPEN', 'CANCELLED'],
        'NOMINATIONS_OPEN': ['NOMINATIONS_CLOSED', 'CANCELLED'],
        'NOMINATIONS_CLOSED': ['VOTING_OPEN', 'CANCELLED'],
        'VOTING_OPEN': ['VOTING_CLOSED', 'CANCELLED'],
        'VOTING_CLOSED': ['RESULTS_PUBLISHED', 'CANCELLED'],
        'RESULTS_PUBLISHED': [],
        'CANCELLED': [],
    }

    def post(self, request, pk):
        new_status = request.data.get('status')

        if not new_status:
            return Response(
                {'error': 'A new election status is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        new_status = str(new_status).upper()

        with transaction.atomic():
            try:
                election = Election.objects.select_for_update().get(pk=pk)
            except Election.DoesNotExist:
                return Response(
                    {'error': 'Election not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            old_status = election.status

            allowed = self.ALLOWED_TRANSITIONS.get(old_status, [])

            if new_status not in allowed:
                return Response(
                    {
                        'error': (
                            f'Cannot change election status '
                            f'from {old_status} to {new_status}.'
                        ),
                        'allowed_transitions': allowed,
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            election.status = new_status
            election.save(update_fields=['status', 'updated_at'])

            ElectionAuditLog.objects.create(
                election=election,
                actor=None,
                action='STATUS_CHANGED',
                details={
                    'positions_voted': len(votes_to_create)
                    
                }
            )

        return Response(
            {
                'message': 'Election status updated successfully.',
                'election_id': election.id,
                'title': election.title,
                'previous_status': old_status,
                'new_status': election.status,
            },
            status=status.HTTP_200_OK
        )

# --------------------------------------------------
# STUDENT VOTER ELIGIBILITY
# --------------------------------------------------

class VoterEligibilityView(APIView):
    permission_classes = [IsActiveAuthenticatedUser]

    def get(self, request, pk):

        try:
            election = Election.objects.get(pk=pk)
        except Election.DoesNotExist:
            return Response(
                {'detail': 'Election not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        profile = getattr(request.user, 'profile', None)

        if (
            not profile
            or profile.role != 'STUDENT'
            or not profile.student_id
        ):
            return Response(
                {'detail': 'Only student accounts can check voter eligibility.'},
                status=status.HTTP_403_FORBIDDEN
            )

        student_id = profile.student_id

        registration = ElectionVoter.objects.filter(
            election=election,
            student_id=student_id
        ).first()

        has_active_enrollment = Enrollment.objects.filter(
            student_id=student_id,
            status='active'
        ).exists()

        is_registered = registration is not None

        is_eligible = (
            is_registered
            and registration.is_eligible
            and has_active_enrollment
        )

        participation = None

        if registration:
            participation = VoterParticipation.objects.filter(
                voter=registration
            ).first()

        has_voted = (
            participation.has_voted
            if participation else False
        )

        can_vote_now = (
            is_eligible
            and election.status == Election.Status.VOTING_OPEN
            and not has_voted
        )

        return Response(
            {
                'election_id': election.id,
                'election_title': election.title,
                'is_registered': is_registered,
                'is_eligible': is_eligible,
                'has_voted': has_voted,
                'can_vote_now': can_vote_now,
                'election_status': election.status,
            },
            status=status.HTTP_200_OK
        )
        
        
class VoterRegistrationView(APIView):
    permission_classes = [IsElectionAdministrator]

    def post(self, request, pk):
        with transaction.atomic():
            election = get_object_or_404(
                Election.objects.select_for_update(),
                pk=pk
            )

            if election.status in [
                'VOTING_CLOSED',
                'RESULTS_PUBLISHED',
                'CANCELLED',
            ]:
                return Response(
                    {
                        'error': 'Voter registration cannot be refreshed for this election.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Students with at least one active enrollment qualify.
            active_student_ids = set(
                Enrollment.objects.filter(
                    status='active'
                ).values_list(
                    'student_id',
                    flat=True
                ).distinct()
            )

            existing_voters = ElectionVoter.objects.filter(
                election=election
            )

            # Mark students without active enrollment as ineligible.
            ineligible_count = existing_voters.exclude(
                student_id__in=active_student_ids
            ).update(
                is_eligible=False,
                eligibility_note='No currently active enrollment.'
            )

            # Restore eligibility if a student has an active enrollment.
            existing_voters.filter(
                student_id__in=active_student_ids
            ).update(
                is_eligible=True,
                eligibility_note=''
            )

            # Find students who have not yet been registered.
            registered_ids = set(
                existing_voters.values_list(
                    'student_id',
                    flat=True
                )
            )

            new_student_ids = active_student_ids - registered_ids

            new_voters = [
                ElectionVoter(
                    election=election,
                    student_id=student_id,
                    is_eligible=True
                )
                for student_id in new_student_ids
            ]

            ElectionVoter.objects.bulk_create(
                new_voters,
                ignore_conflicts=True
            )

            # Create participation records without storing ballot choices.
            voter_ids = ElectionVoter.objects.filter(
                election=election,
                is_eligible=True
            ).values_list('id', flat=True)

            existing_participation_ids = set(
                VoterParticipation.objects.filter(
                    voter_id__in=voter_ids
                ).values_list('voter_id', flat=True)
            )

            new_participation = [
                VoterParticipation(voter_id=voter_id)
                for voter_id in voter_ids
                if voter_id not in existing_participation_ids
            ]

            VoterParticipation.objects.bulk_create(
                new_participation,
                ignore_conflicts=True
            )

            eligible_count = ElectionVoter.objects.filter(
                election=election,
                is_eligible=True
            ).count()

            ElectionAuditLog.objects.create(
                election=election,
                actor=request.user,
                action='VOTER_REGISTER_GENERATED',
                details={
                    'eligible_voters': eligible_count,
                    'new_registrations': len(new_student_ids),
                    'new_participation_records': len(new_participation),
                    'marked_ineligible': ineligible_count,
                }
            )

        return Response(
            {
                'message': 'Voter register generated successfully.',
                'election_id': election.id,
                'eligible_voters': eligible_count,
                'new_registrations': len(new_student_ids),
                'marked_ineligible': ineligible_count,
            },
            status=status.HTTP_200_OK
        )
        
        
class CastVoteView(APIView):
    permission_classes = [IsActiveAuthenticatedUser]

    def post(self, request, pk):
        selections = request.data.get('votes')

        if not isinstance(selections, list) or not selections:
            return Response(
                {'error': 'Submit at least one vote.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            election = get_object_or_404(
                Election.objects.select_for_update(),
                pk=pk
            )

            if election.status != 'VOTING_OPEN':
                return Response(
                    {'error': 'Voting is not currently open.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            now = timezone.now()

            if not (election.voting_start <= now <= election.voting_end):
                return Response(
                    {'error': 'Voting is outside the scheduled voting period.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Identify the authenticated student.
            profile = UserProfile.objects.filter(
                user=request.user
            ).select_related('student').first()

            if not profile or profile.role != 'STUDENT' or not profile.student_id:
                return Response(
                    {'error': 'Only registered students can vote.'},
                    status=status.HTTP_403_FORBIDDEN
                )

            student = profile.student

            # Confirm the student still has an active enrollment.
            if not Enrollment.objects.filter(
                student=student,
                status='active'
            ).exists():
                return Response(
                    {'error': 'You do not have an active enrollment and are not eligible to vote.'},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Lock the voter's registration to prevent concurrent voting.
            voter = ElectionVoter.objects.select_for_update().filter(
                election=election,
                student=student,
                is_eligible=True
            ).first()

            if not voter:
                return Response(
                    {'error': 'You are not registered as an eligible voter for this election.'},
                    status=status.HTTP_403_FORBIDDEN
                )

            participation = VoterParticipation.objects.select_for_update().filter(
                voter=voter
            ).first()

            if not participation:
                return Response(
                    {'error': 'Your voter participation record is missing. Contact the election administrator.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if participation.has_voted:
                return Response(
                    {'error': 'You have already voted in this election.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Every active position must receive exactly one selection.
            active_positions = list(
                ElectionPosition.objects.filter(
                    election=election,
                    is_active=True
                )
            )

            if not active_positions:
                return Response(
                    {'error': 'This election has no active positions.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                submitted_position_ids = [
                    int(item['position'])
                    for item in selections
                ]
                submitted_candidate_ids = [
                    int(item['candidate'])
                    for item in selections
                ]
            except (KeyError, TypeError, ValueError):
                return Response(
                    {
                        'error': 'Each vote must contain valid position and candidate IDs.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if len(submitted_position_ids) != len(set(submitted_position_ids)):
                return Response(
                    {'error': 'You can select only one candidate per position.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            active_position_ids = {
                position.id for position in active_positions
            }

            if set(submitted_position_ids) != active_position_ids:
                return Response(
                    {
                        'error': 'You must submit exactly one selection for every active election position.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Validate every candidate before recording any votes.
            votes_to_create = []

            for item in selections:
                position = next(
                    (
                        p for p in active_positions
                        if p.id == int(item['position'])
                    ),
                    None
                )

                if not position:
                    return Response(
                        {'error': 'Invalid election position.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                candidate = CandidateApplication.objects.filter(
                    pk=int(item['candidate']),
                    election=election,
                    position=position,
                    status=CandidateApplication.Status.APPROVED
                ).first()

                if not candidate:
                    return Response(
                        {
                            'error': 'One or more selected candidates are invalid or not approved.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                vote = ElectionVote(
                    election=election,
                    position=position,
                    candidate=candidate
                )

                vote.full_clean()
                votes_to_create.append(vote)

            # Save anonymous ballot selections.
            ElectionVote.objects.bulk_create(votes_to_create)

            # Mark participation only after all selections are saved.
            participation.has_voted = True
            participation.voted_at = now
            participation.save(
                update_fields=['has_voted', 'voted_at']
            )

            # Never record candidate selections in the audit log.
            ElectionAuditLog.objects.create(
                election=election,
                actor=request.user,
                action='VOTE_CAST',
                details={
                    'student_id': student.id,
                    'positions_voted': len(votes_to_create)
                }
            )

        return Response(
            {
                'message': 'Your vote has been submitted successfully.',
                'election_id': election.id,
                'positions_voted': len(votes_to_create)
            },
            status=status.HTTP_201_CREATED
        )
        
        
        
class ElectionTurnoutView(APIView):
    permission_classes = [IsActiveAuthenticatedUser]

    def get(self, request, pk):
        election = get_object_or_404(Election, pk=pk)

        total_registered = ElectionVoter.objects.filter(
            election=election
        ).count()

        eligible_voters = ElectionVoter.objects.filter(
            election=election,
            is_eligible=True
        ).count()

        votes_cast = VoterParticipation.objects.filter(
            voter__election=election,
            voter__is_eligible=True,
            has_voted=True
        ).count()

        turnout_percentage = (
            round((votes_cast / eligible_voters) * 100, 2)
            if eligible_voters else 0
        )

        data = {
            'election_id': election.id,
            'total_registered': total_registered,
            'eligible_voters': eligible_voters,
            'votes_cast': votes_cast,
            'turnout_percentage': turnout_percentage,
        }

        return Response(data, status=status.HTTP_200_OK)


class ElectionResultsView(APIView):
    permission_classes = [IsActiveAuthenticatedUser]

    def get(self, request, pk):
        election = get_object_or_404(Election, pk=pk)

        if election.status not in [
            'VOTING_CLOSED',
            'RESULTS_PUBLISHED',
        ]:
            return Response(
                {
                    'error': (
                        'Candidate results are unavailable until '
                        'voting has closed.'
                    )
                },
                status=status.HTTP_403_FORBIDDEN
            )

        position_results = []

        positions = ElectionPosition.objects.filter(
            election=election,
            is_active=True
        ).order_by('display_order', 'id')

        for position in positions:
            candidates = CandidateApplication.objects.filter(
                election=election,
                position=position,
                status=CandidateApplication.Status.APPROVED
            ).select_related('student').order_by('student__name')

            total_votes = ElectionVote.objects.filter(
                election=election,
                position=position
            ).count()

            candidate_results = []

            for candidate in candidates:
                candidate_votes = ElectionVote.objects.filter(
                    election=election,
                    position=position,
                    candidate=candidate
                ).count()

                percentage = (
                    round((candidate_votes / total_votes) * 100, 2)
                    if total_votes else 0
                )

                candidate_results.append({
                    'candidate_id': candidate.id,
                    'candidate_name': candidate.student.name,
                    'votes': candidate_votes,
                    'percentage': percentage,
                })

            position_results.append({
                'position_id': position.id,
                'position_title': position.title,
                'total_votes': total_votes,
                'candidates': candidate_results,
            })

        data = {
            'election_id': election.id,
            'election_title': election.title,
            'status': election.status,
            'positions': position_results,
        }

        return Response(data, status=status.HTTP_200_OK)
    
    
    
class ElectionAuditLogView(APIView):
    permission_classes = [IsElectionAdministrator]

    def get(self, request, pk=None):
        logs = ElectionAuditLog.objects.select_related(
            'election',
            'actor'
        ).order_by('-created_at')

        if pk is not None:
            if not Election.objects.filter(pk=pk).exists():
                return Response(
                    {'error': 'Election not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            logs = logs.filter(election_id=pk)

        serializer = ElectionAuditLogSerializer(logs, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )





