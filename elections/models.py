
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from students.models import Student


class Election(models.Model):

    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        NOMINATIONS_OPEN = 'NOMINATIONS_OPEN', 'Nominations Open'
        NOMINATIONS_CLOSED = 'NOMINATIONS_CLOSED', 'Nominations Closed'
        VOTING_OPEN = 'VOTING_OPEN', 'Voting Open'
        VOTING_CLOSED = 'VOTING_CLOSED', 'Voting Closed'
        RESULTS_PUBLISHED = 'RESULTS_PUBLISHED', 'Results Published'
        CANCELLED = 'CANCELLED', 'Cancelled'

    title = models.CharField(max_length=200)

    description = models.TextField(blank=True)

    academic_year = models.CharField(
        max_length=20,
        blank=True
    )

    nomination_start = models.DateTimeField(
        null=True,
        blank=True
    )

    nomination_end = models.DateTimeField(
        null=True,
        blank=True
    )

    voting_start = models.DateTimeField(
        null=True,
        blank=True
    )

    voting_end = models.DateTimeField(
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.DRAFT
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='created_elections'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def clean(self):
        super().clean()

        if (
            self.nomination_start
            and self.nomination_end
            and self.nomination_end <= self.nomination_start
        ):
            raise ValidationError({
                'nomination_end':
                'Nomination end must be after nomination start.'
            })

        if (
            self.voting_start
            and self.voting_end
            and self.voting_end <= self.voting_start
        ):
            raise ValidationError({
                'voting_end':
                'Voting end must be after voting start.'
            })

        if (
            self.nomination_end
            and self.voting_start
            and self.voting_start < self.nomination_end
        ):
            raise ValidationError({
                'voting_start':
                'Voting cannot start before nominations close.'
            })

    def __str__(self):
        return self.title


class ElectionPosition(models.Model):

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name='positions'
    )

    title = models.CharField(max_length=150)

    description = models.TextField(blank=True)

    display_order = models.PositiveIntegerField(default=0)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['display_order', 'title']

        constraints = [
            models.UniqueConstraint(
                fields=['election', 'title'],
                name='unique_election_position_title'
            )
        ]

    def __str__(self):
        return f'{self.title} - {self.election.title}'


class CandidateApplication(models.Model):

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending Approval'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        WITHDRAWN = 'WITHDRAWN', 'Withdrawn'

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name='candidate_applications'
    )

    position = models.ForeignKey(
        ElectionPosition,
        on_delete=models.PROTECT,
        related_name='candidate_applications'
    )

    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        related_name='election_applications'
    )

    manifesto = models.TextField(blank=True)

    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING
    )

    submitted_at = models.DateTimeField(auto_now_add=True)

    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_candidate_applications'
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    rejection_reason = models.TextField(blank=True)

    class Meta:
        ordering = ['-submitted_at']

        constraints = [
            models.UniqueConstraint(
                fields=['election', 'student'],
                name='one_candidate_position_per_election'
            )
        ]

    def clean(self):
        super().clean()

        if (
            self.position_id
            and self.election_id
            and self.position.election_id != self.election_id
        ):
            raise ValidationError({
                'position':
                'The selected position does not belong to this election.'
            })

    def __str__(self):
        return f'{self.student} - {self.position}'


class ElectionVoter(models.Model):
    """
    Stores the eligible voter register for an election.
    """

    election = models.ForeignKey(
        Election,
        on_delete=models.CASCADE,
        related_name='eligible_voters'
    )

    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        related_name='election_registrations'
    )

    registered_at = models.DateTimeField(auto_now_add=True)

    is_eligible = models.BooleanField(default=True)

    eligibility_note = models.CharField(
        max_length=255,
        blank=True
    )

    class Meta:
        ordering = ['student__name']

        constraints = [
            models.UniqueConstraint(
                fields=['election', 'student'],
                name='one_voter_registration_per_election'
            )
        ]

    def __str__(self):
        return f'{self.student} - {self.election}'


class VoterParticipation(models.Model):
    """
    Tracks whether an eligible voter has participated.
    This model does not store the candidate selected.
    """

    voter = models.OneToOneField(
        ElectionVoter,
        on_delete=models.PROTECT,
        related_name='participation'
    )

    has_voted = models.BooleanField(default=False)

    voted_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(has_voted=True, voted_at__isnull=False)
                    | Q(has_voted=False, voted_at__isnull=True)
                ),
                name='valid_voter_participation_status'
            )
        ]

    def __str__(self):
        return f'{self.voter} - Voted: {self.has_voted}'


class ElectionVote(models.Model):
    """
    Stores an anonymous candidate selection.
    Deliberately contains no voter or student foreign key.
    """

    election = models.ForeignKey(
        Election,
        on_delete=models.PROTECT,
        related_name='votes'
    )

    position = models.ForeignKey(
        ElectionPosition,
        on_delete=models.PROTECT,
        related_name='votes'
    )

    candidate = models.ForeignKey(
        CandidateApplication,
        on_delete=models.PROTECT,
        related_name='votes'
    )


  
    def clean(self):
        super().clean()

        if (
            self.position_id
            and self.election_id
            and self.position.election_id != self.election_id
        ):
            raise ValidationError({
                'position':
                'This position does not belong to the selected election.'
            })

        if (
            self.candidate_id
            and self.election_id
            and self.candidate.election_id != self.election_id
        ):
            raise ValidationError({
                'candidate':
                'This candidate does not belong to the selected election.'
            })

        if (
            self.candidate_id
            and self.position_id
            and self.candidate.position_id != self.position_id
        ):
            raise ValidationError({
                'candidate':
                'This candidate is not contesting the selected position.'
            })

        if (
            self.candidate_id
            and self.candidate.status != CandidateApplication.Status.APPROVED
        ):
            raise ValidationError({
                'candidate':
                'Only approved candidates can receive votes.'
            })

    def __str__(self):
        return f'Vote for {self.candidate}'


class ElectionAuditLog(models.Model):

    election = models.ForeignKey(
        Election,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs'
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='election_audit_actions'
    )

    action = models.CharField(max_length=100)

    details = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.action} - {self.created_at}'
