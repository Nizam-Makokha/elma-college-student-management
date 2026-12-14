
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.db.models import Q, F


class ClassGroup(models.Model):

    STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
    ]

    name = models.CharField(
        max_length=150
    )

    code = models.CharField(
        max_length=30,
        unique=True
    )

    course = models.ForeignKey(
        'courses.Course',
        on_delete=models.PROTECT,
        related_name='class_groups'
    )

    capacity = models.PositiveIntegerField(
        default=30,
        validators=[MinValueValidator(1)]
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='active'
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ['course__name', 'name']
        verbose_name = 'Class'
        verbose_name_plural = 'Classes'

    def __str__(self):
        return f"{self.name} - {self.course.name}"


class TimetableSession(models.Model):

    DAY_CHOICES = [
        ('monday', 'Monday'),
        ('tuesday', 'Tuesday'),
        ('wednesday', 'Wednesday'),
        ('thursday', 'Thursday'),
        ('friday', 'Friday'),
        ('saturday', 'Saturday'),
        ('sunday', 'Sunday'),
    ]

    SESSION_TYPE_CHOICES = [
        ('lecture', 'Lecture'),
        ('practical', 'Practical'),
        ('tutorial', 'Tutorial'),
    ]

    class_group = models.ForeignKey(
        ClassGroup,
        on_delete=models.CASCADE,
        related_name='timetable_sessions'
    )

    title = models.CharField(
        max_length=150
    )

    day = models.CharField(
        max_length=15,
        choices=DAY_CHOICES
    )

    start_time = models.TimeField()

    end_time = models.TimeField()

    instructor = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name='timetable_sessions'
    )

    venue = models.CharField(
        max_length=100
    )

    session_type = models.CharField(
        max_length=20,
        choices=SESSION_TYPE_CHOICES,
        default='lecture'
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ['day', 'start_time']

        constraints = [
            models.CheckConstraint(
                condition=Q(end_time__gt=F('start_time')),
                name='session_end_after_start'
            )
        ]

        verbose_name = 'Timetable Session'
        verbose_name_plural = 'Timetable Sessions'

    def __str__(self):
        return (
            f"{self.class_group.name} - "
            f"{self.title} - {self.day}"
        )
