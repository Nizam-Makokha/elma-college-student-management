
from django.contrib import admin

from .models import (
    Election,
    ElectionPosition,
    CandidateApplication,
    ElectionVoter,
    VoterParticipation,
    ElectionVote,
    ElectionAuditLog,
)


class ElectionPositionInline(admin.TabularInline):
    model = ElectionPosition
    extra = 1


@admin.register(Election)
class ElectionAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'academic_year',
        'status',
        'nomination_start',
        'voting_start',
        'voting_end',
    )

    list_filter = ('status', 'academic_year')
    search_fields = ('title', 'academic_year')
    inlines = [ElectionPositionInline]

    readonly_fields = ('created_at', 'updated_at')


@admin.register(ElectionPosition)
class ElectionPositionAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'election',
        'display_order',
        'is_active',
    )

    list_filter = ('election', 'is_active')
    search_fields = ('title', 'election__title')


@admin.register(CandidateApplication)
class CandidateApplicationAdmin(admin.ModelAdmin):
    list_display = (
        'student',
        'election',
        'position',
        'status',
        'submitted_at',
        'reviewed_by',
    )

    list_filter = ('status', 'election', 'position')
    search_fields = (
        'student__name',
        'student__admission_number',
        'election__title',
    )

    readonly_fields = ('submitted_at',)

    def get_readonly_fields(self, request, obj=None):
        if obj:
            return (
                'election',
                'position',
                'student',
                'manifesto',
                'submitted_at',
            )
        return ('submitted_at',)


@admin.register(ElectionVoter)
class ElectionVoterAdmin(admin.ModelAdmin):
    list_display = (
        'student',
        'election',
        'is_eligible',
        'registered_at',
    )

    list_filter = ('election', 'is_eligible')
    search_fields = (
        'student__name',
        'student__admission_number',
    )

    readonly_fields = ('registered_at',)


@admin.register(VoterParticipation)
class VoterParticipationAdmin(admin.ModelAdmin):
    list_display = (
        'voter',
        'has_voted',
        'voted_at',
    )

    list_filter = ('has_voted',)
    readonly_fields = ('voter', 'has_voted', 'voted_at')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(ElectionVote)
class ElectionVoteAdmin(admin.ModelAdmin):
    list_display = (
        'election',
        'position',
        'candidate',
    )

    list_filter = ('election', 'position')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(ElectionAuditLog)
class ElectionAuditLogAdmin(admin.ModelAdmin):
    list_display = (
        'election',
        'actor',
        'action',
        'created_at',
    )

    list_filter = ('action', 'created_at')
    search_fields = ('action', 'actor__username')

    readonly_fields = (
        'election',
        'actor',
        'action',
        'details',
        'created_at',
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
