
from django.db import models


class Course(models.Model):

    name = models.CharField(
        max_length=200
    )

    code = models.CharField(
        max_length=20,
        unique=True
    )

    description = models.TextField()

    duration = models.CharField(
        max_length=100
    )

    fee = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    status = models.BooleanField(
        default=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.name} ({self.code})"

    class Meta:
        ordering = ['id']
        verbose_name = 'Course'
        verbose_name_plural = 'Courses'
