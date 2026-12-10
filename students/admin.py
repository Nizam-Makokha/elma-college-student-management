from django.contrib import admin
from .models import Student


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'name',
        'admission_number',
        'email',
        'course',
        'age'
    )

    search_fields = (
        'name',
        'admission_number',
        'email'
    )

    list_filter = (
        'course',
    )