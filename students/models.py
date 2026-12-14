from django.db import models


class Student(models.Model):

    name = models.CharField(max_length=100)

    admission_number = models.CharField(
        max_length=20,
        unique=True
    )

    email = models.EmailField(unique=True)

    # Temporary legacy field.
    # We will replace its use with Enrollment.
    course = models.CharField(max_length=100)

    age = models.PositiveIntegerField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Enrollment(models.Model):

    STATUS_CHOICES = [
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='enrollments'
    )

    course = models.ForeignKey(
        'courses.Course',
        on_delete=models.PROTECT,
        related_name='enrollments'
    )
    
    class_group = models.ForeignKey(
            'classrooms.ClassGroup',
            on_delete=models.PROTECT,
            null=True,
            blank=True,
            related_name='enrollments'
        )

    enrolled_at = models.DateTimeField(auto_now_add=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='active'
    )
    
    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(
                fields=['student', 'course'],
                name='unique_student_course_enrollment'
            )
        ]

    def __str__(self):
        return f"{self.student.name} - {self.course.name}"