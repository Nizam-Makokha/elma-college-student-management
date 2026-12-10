
from django.contrib import admin
from .models import Course


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'name',
        'code',
        'duration',
        'fee',
        'status',
        'created_at',
    )

    list_filter = (
        'status',
        'created_at',
    )

    search_fields = (
        'name',
        'code',
        'description',
    )

    ordering = ('name',)

    list_editable = (
        'status',
        'fee',
    )

    readonly_fields = (
        'created_at',
        'updated_at',
    )
