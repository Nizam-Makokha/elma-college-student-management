
from decimal import Decimal

from django.db import models
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db.models import Q


class GradingScale(models.Model):
    """
    Defines percentage ranges and their corresponding college grades.

    Distinction: 70-100%
    Credit: 60-69.99%
    Pass: 50-59.99%
    Fail: 0-49.99%
    """

    grade = models.CharField(max_length=20, unique=True)

    minimum_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0.00')),
            MaxValueValidator(Decimal('100.00')),
        ]
    )

    maximum_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0.00')),
            MaxValueValidator(Decimal('100.00')),
        ]
    )

    description = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ['minimum_percentage']
        constraints = [
            models.CheckConstraint(
                condition=Q(
                    minimum_percentage__lte=models.F('maximum_percentage')
                ),
                name='valid_grading_percentage_range'
            )
        ]

    def clean(self):
        super().clean()

        if self.minimum_percentage > self.maximum_percentage:
            raise ValidationError(
                "Minimum percentage cannot exceed maximum percentage."
            )

        overlapping = GradingScale.objects.exclude(pk=self.pk).filter(
            minimum_percentage__lte=self.maximum_percentage,
            maximum_percentage__gte=self.minimum_percentage
        )

        if overlapping.exists():
            raise ValidationError(
                "This grading range overlaps an existing grade."
            )

    def __str__(self):
        return (
            f"{self.grade}: "
            f"{self.minimum_percentage}% - {self.maximum_percentage}%"
        )


class Examination(models.Model):

    EXAM_TYPE_CHOICES = [
        ('cat', 'CAT'),
        ('midterm', 'Midterm'),
        ('final', 'Final Examination'),
        ('practical', 'Practical'),
        ('supplementary', 'Supplementary'),
    ]

    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('scheduled', 'Scheduled'),
        ('completed', 'Completed'),
        ('published', 'Published'),
        ('cancelled', 'Cancelled'),
    ]

    course = models.ForeignKey(
        'courses.Course',
        on_delete=models.PROTECT,
        related_name='examinations'
    )

    title = models.CharField(max_length=200)

    exam_type = models.CharField(
        max_length=20,
        choices=EXAM_TYPE_CHOICES
    )

    exam_date = models.DateField()

    start_time = models.TimeField()

    end_time = models.TimeField()

    venue = models.CharField(max_length=150)

    maximum_marks = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0.01'))
        ]
    )

    pass_marks = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0.00'))
        ]
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-exam_date', 'start_time']
        constraints = [
            models.CheckConstraint(
                condition=Q(end_time__gt=models.F('start_time')),
                name='exam_end_after_start'
            ),
            models.CheckConstraint(
                condition=Q(pass_marks__lte=models.F('maximum_marks')),
                name='exam_pass_marks_not_above_maximum'
            )
        ]

    def clean(self):
        super().clean()

        if self.pass_marks > self.maximum_marks:
            raise ValidationError(
                "Pass marks cannot exceed maximum marks."
            )

        if self.end_time <= self.start_time:
            raise ValidationError(
                "Examination end time must be after start time."
            )

    def __str__(self):
        return f"{self.title} - {self.course.name}"


class ExaminationResult(models.Model):

    examination = models.ForeignKey(
        Examination,
        on_delete=models.PROTECT,
        related_name='results'
    )

    enrollment = models.ForeignKey(
        'students.Enrollment',
        on_delete=models.PROTECT,
        related_name='examination_results'
    )

    marks_obtained = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal('0.00'))
        ]
    )

    percentage = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        default=Decimal('0.00')
    )

    grade = models.CharField(max_length=20, blank=True)

    remarks = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['enrollment__student__name']
        constraints = [
            models.UniqueConstraint(
                fields=['examination', 'enrollment'],
                name='unique_examination_enrollment_result'
            ),
            models.CheckConstraint(
                condition=Q(marks_obtained__gte=0),
                name='result_marks_not_negative'
            )
        ]

    def clean(self):
        super().clean()

        if not self.examination_id or not self.enrollment_id:
            return

        if self.examination.course_id != self.enrollment.course_id:
            raise ValidationError(
                "The examination course must match the student's enrolled course."
            )

        if self.enrollment.status == 'cancelled':
            raise ValidationError(
                "Cannot record results for a cancelled enrollment."
            )

        if self.marks_obtained > self.examination.maximum_marks:
            raise ValidationError(
                "Marks obtained cannot exceed the examination maximum marks."
            )

    def calculate_grade(self):
        grading_scale = GradingScale.objects.filter(
            minimum_percentage__lte=self.percentage,
            maximum_percentage__gte=self.percentage
        ).first()

        return grading_scale.grade if grading_scale else ''

    def save(self, *args, **kwargs):
        if self.examination_id and self.examination.maximum_marks:
            self.percentage = (
                self.marks_obtained / self.examination.maximum_marks
            ) * Decimal('100')

            self.percentage = self.percentage.quantize(
                Decimal('0.01')
            )

            self.grade = self.calculate_grade()

        super().save(*args, **kwargs)

    def __str__(self):
        return (
            f"{self.enrollment.student.name} - "
            f"{self.examination.title}"
        )
