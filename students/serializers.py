from django.contrib.postgres import validators
from rest_framework import serializers
from .models import Student, Enrollment
from courses.models import Course


class StudentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Student
        fields = [
            'id',
            'name',
            'admission_number',
            'email',
            'course',
            'age',
            'created_at'
        ]

        read_only_fields = ['id', 'created_at']


class EnrollmentSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='student.name',
        read_only=True
    )

    course_name = serializers.CharField(
        source='course.name',
        read_only=True
    )

    course_code = serializers.CharField(
        source='course.code',
        read_only=True
    )


    def validate(self, attrs):

        student = attrs.get(
            'student',
            self.instance.student if self.instance else None
        )

        course = attrs.get(
            'course',
            self.instance.course if self.instance else None
        )

        # Prevent new enrollments into inactive courses.
        # Allow updates to existing enrollments if their
        # current course has since become inactive.
        if course and not course.status:
            if self.instance is None or course != self.instance.course or student != self.instance.student:
                raise serializers.ValidationError({
                    'course': 'This course is inactive and cannot accept new enrollments.'
                })

        # Prevent duplicate student-course enrollments.
        if student and course:

            existing = Enrollment.objects.filter(
                student=student,
                course=course
            )

            if self.instance:
                existing = existing.exclude(
                    pk=self.instance.pk
                )

            if existing.exists():
                raise serializers.ValidationError({
                    'course': 'This student is already enrolled in this course.'
                })

        return attrs
    
    class Meta:
        model = Enrollment
        validators = []
        fields = [
            'id',
            'student',
            'student_name',
            'course',
            'course_name',
            'course_code',
            'enrolled_at',
            'status'
        ]

        read_only_fields = [
            'id',
            'enrolled_at'
        ]