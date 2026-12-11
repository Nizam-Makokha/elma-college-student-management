
from django.contrib import admin
from .models import Examination, ExaminationResult, GradingScale


@admin.register(GradingScale)
class GradingScaleAdmin(admin.ModelAdmin):
    list_display = (
        'grade',
        'minimum_percentage',
        'maximum_percentage',
        'description',
    )

    ordering = ('minimum_percentage',)


@admin.register(Examination)
class ExaminationAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'course',
        'exam_type',
        'exam_date',
        'start_time',
        'end_time',
        'status',
    )

    list_filter = (
        'exam_type',
        'status',
        'exam_date',
        'course',
    )

    search_fields = (
        'title',
        'course__name',
        'venue',
    )


@admin.register(ExaminationResult)
class ExaminationResultAdmin(admin.ModelAdmin):
    list_display = (
        'examination',
        'enrollment',
        'marks_obtained',
        'percentage',
        'grade',
    )

    list_filter = (
        'examination',
        'grade',
    )

    search_fields = (
        'enrollment__student__name',
        'enrollment__student__admission_number',
        'examination__title',
    )
