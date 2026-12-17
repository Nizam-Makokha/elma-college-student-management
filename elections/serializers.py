
from rest_framework import serializers

from .models import (
    Election,
    ElectionPosition,
    CandidateApplication,
    ElectionAuditLog,
)


from rest_framework import serializers
from .models import ElectionVoter, VoterParticipation, ElectionVote


class ElectionTurnoutSerializer(serializers.Serializer):
    election_id = serializers.IntegerField()
    total_registered = serializers.IntegerField()
    eligible_voters = serializers.IntegerField()
    votes_cast = serializers.IntegerField()
    turnout_percentage = serializers.FloatField()


class CandidateResultSerializer(serializers.Serializer):
    candidate_id = serializers.IntegerField()
    candidate_name = serializers.CharField()
    votes = serializers.IntegerField()
    percentage = serializers.FloatField()


class PositionResultSerializer(serializers.Serializer):
    position_id = serializers.IntegerField()
    position_title = serializers.CharField()
    total_votes = serializers.IntegerField()
    candidates = CandidateResultSerializer(many=True)


class ElectionResultsSerializer(serializers.Serializer):
    election_id = serializers.IntegerField()
    election_title = serializers.CharField()
    status = serializers.CharField()
    positions = PositionResultSerializer(many=True)


class ElectionPositionSerializer(serializers.ModelSerializer):

    class Meta:
        model = ElectionPosition
        fields = [
            'id',
            'election',
            'title',
            'description',
            'display_order',
            'is_active',
            'created_at',
        ]

        read_only_fields = ['id', 'created_at']


class ElectionSerializer(serializers.ModelSerializer):

    positions = ElectionPositionSerializer(
        many=True,
        read_only=True
    )

    created_by_name = serializers.CharField(
        source='created_by.username',
        read_only=True
    )

    class Meta:
        model = Election
        fields = [
            'id',
            'title',
            'description',
            'academic_year',
            'nomination_start',
            'nomination_end',
            'voting_start',
            'voting_end',
            'status',
            'created_by',
            'created_by_name',
            'positions',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'status',
            'created_by',
            'created_at',
            'updated_at',
        ]

    def validate(self, attrs):

        instance = self.instance

        nomination_start = attrs.get(
            'nomination_start',
            getattr(instance, 'nomination_start', None)
        )

        nomination_end = attrs.get(
            'nomination_end',
            getattr(instance, 'nomination_end', None)
        )

        voting_start = attrs.get(
            'voting_start',
            getattr(instance, 'voting_start', None)
        )

        voting_end = attrs.get(
            'voting_end',
            getattr(instance, 'voting_end', None)
        )

        errors = {}

        if (
            nomination_start
            and nomination_end
            and nomination_end <= nomination_start
        ):
            errors['nomination_end'] = (
                'Nomination end must be after nomination start.'
            )

        if (
            voting_start
            and voting_end
            and voting_end <= voting_start
        ):
            errors['voting_end'] = (
                'Voting end must be after voting start.'
            )

        if (
            nomination_end
            and voting_start
            and voting_start < nomination_end
        ):
            errors['voting_start'] = (
                'Voting cannot start before nominations close.'
            )

        if errors:
            raise serializers.ValidationError(errors)

        return attrs



class CandidateApplicationSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='student.name',
        read_only=True
    )

    admission_number = serializers.CharField(
        source='student.admission_number',
        read_only=True
    )

    election_title = serializers.CharField(
        source='election.title',
        read_only=True
    )

    position_title = serializers.CharField(
        source='position.title',
        read_only=True
    )

    class Meta:
        model = CandidateApplication

        fields = [
            'id',
            'election',
            'election_title',
            'position',
            'position_title',
            'student',
            'student_name',
            'admission_number',
            'manifesto',
            'status',
            'submitted_at',
            'reviewed_by',
            'reviewed_at',
            'rejection_reason',
        ]

        read_only_fields = [
            'id',
            'student',
            'status',
            'submitted_at',
            'reviewed_by',
            'reviewed_at',
            'rejection_reason',
        ]

    def validate(self, attrs):

        election = attrs.get('election')
        position = attrs.get('position')

        if (
            election
            and position
            and position.election_id != election.id
        ):
            raise serializers.ValidationError({
                'position':
                'This position does not belong to the selected election.'
            })

        if position and not position.is_active:
            raise serializers.ValidationError({
                'position':
                'Applications are not available for this position.'
            })

        if election and election.status != Election.Status.NOMINATIONS_OPEN:
            raise serializers.ValidationError({
                'election':
                'Candidate applications are not currently open.'
            })

        # Prevent a student from applying for multiple positions
        # in the same election.
        request = self.context.get('request')

        if request and request.user.is_authenticated and election:

            profile = getattr(request.user, 'profile', None)

            if profile and profile.student_id:

                existing_application = CandidateApplication.objects.filter(
                    election=election,
                    student_id=profile.student_id
                ).exists()

                if existing_application:
                    raise serializers.ValidationError({
                        'election':
                        'You have already submitted an application for this election. You can only apply for one position per election.'
                    })

        return attrs

    
class ElectionAuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(
        source='actor.username',
        read_only=True,
        allow_null=True
    )

    election_title = serializers.CharField(
        source='election.title',
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = ElectionAuditLog
        fields = [
            'id',
            'election',
            'election_title',
            'actor',
            'actor_username',
            'action',
            'details',
            'created_at',
        ]
        read_only_fields = fields

