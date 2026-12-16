
from django.contrib.auth.models import User
from django.db import transaction
import secrets

from rest_framework import serializers

from .models import Student, Enrollment
from accounts.models import UserProfile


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

    def validate_admission_number(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "This admission number is already being used as a username."
            )
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email already belongs to an existing user account."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):

        # Create student record
        student = Student.objects.create(**validated_data)

        # Generate temporary password
        temporary_password = secrets.token_urlsafe(12)

        # Split student's name
        name_parts = student.name.strip().split()

        first_name = name_parts[0] if name_parts else ''
        last_name = ' '.join(name_parts[1:])

        # Create student login account
        user = User.objects.create_user(
            username=student.admission_number,
            email=student.email,
            first_name=first_name,
            last_name=last_name,
            password=temporary_password,
            is_active=True,
            is_staff=False
        )

        # Create or update user profile
        profile, _ = UserProfile.objects.get_or_create(user=user)

        profile.role = 'STUDENT'
        profile.student = student
        profile.must_change_password = True
        profile.save()

        # Keep temporary password for the creation response
        student._temporary_password = temporary_password

        return student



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

    class_group_name = serializers.CharField(
        source='class_group.name',
        read_only=True,
        allow_null=True
    )

    class_group_code = serializers.CharField(
        source='class_group.code',
        read_only=True,
        allow_null=True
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

        if course and not course.status:
            if (
                self.instance is None
                or course != self.instance.course
                or student != self.instance.student
            ):
                raise serializers.ValidationError({
                    'course': (
                        'This course is inactive and cannot '
                        'accept new enrollments.'
                    )
                })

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
                    'course': (
                        'This student is already enrolled '
                        'in this course.'
                    )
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
            'class_group',
            'class_group_name',
            'class_group_code',
            'enrolled_at',
            'status'
        ]

        read_only_fields = [
            'id',
            'enrolled_at',
            'class_group'
        ]
