
import secrets

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import transaction

from rest_framework import serializers

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from students.models import Student

from .models import UserProfile


class CollegeTokenObtainPairSerializer(TokenObtainPairSerializer):

    @classmethod
    def get_token(cls, user):

        token = super().get_token(user)

        if user.is_superuser:
            role = 'ADMIN'
        else:
            profile, _ = UserProfile.objects.get_or_create(
                user=user
            )
            role = profile.role

        token['role'] = role

        return token

    def validate(self, attrs):

        data = super().validate(attrs)

        profile, _ = UserProfile.objects.get_or_create(
            user=self.user
        )

        if self.user.is_superuser and profile.role != 'ADMIN':
            profile.role = 'ADMIN'
            profile.save(update_fields=['role'])

        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
            'role': profile.role,
            'must_change_password': profile.must_change_password,
        }

        return data


class AdminCreateUserSerializer(serializers.Serializer):

    username = serializers.CharField(max_length=150)

    email = serializers.EmailField()

    first_name = serializers.CharField(max_length=150)

    last_name = serializers.CharField(max_length=150)

    role = serializers.ChoiceField(
        choices=[
            ('STAFF', 'Staff'),
            ('STUDENT', 'Student'),
        ]
    )

    student_id = serializers.IntegerField(
        required=False,
        allow_null=True
    )

    def validate_username(self, value):

        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "This username already exists."
            )

        return value

    def validate_email(self, value):

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email already has an account."
            )

        return value

    def validate(self, attrs):

        role = attrs['role']
        student_id = attrs.get('student_id')

        if role == 'STUDENT' and not student_id:
            raise serializers.ValidationError({
                'student_id': 'A student account must be linked to a student record.'
            })

        if role == 'STAFF' and student_id:
            raise serializers.ValidationError({
                'student_id': 'Staff accounts cannot be linked to student records.'
            })

        if role == 'STUDENT':

            student = Student.objects.filter(
                id=student_id
            ).first()

            if not student:
                raise serializers.ValidationError({
                    'student_id': 'Student record does not exist.'
                })

            if UserProfile.objects.filter(student=student).exists():
                raise serializers.ValidationError({
                    'student_id': 'This student already has an account.'
                })

            if student.email.lower() != attrs['email'].lower():
                raise serializers.ValidationError({
                    'email': 'The account email must match the student record email.'
                })

            attrs['_student'] = student

        return attrs

    @transaction.atomic
    def create(self, validated_data):

        student = validated_data.pop('_student', None)

        validated_data.pop('student_id', None)

        role = validated_data.pop('role')

        temporary_password = secrets.token_urlsafe(12)

        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            password=temporary_password,
            is_active=True,
            is_staff=False,
        )

        profile = user.profile

        profile.role = role
        profile.student = student
        profile.must_change_password = True

        profile.save()

        return {
            'user': user,
            'role': role,
            'temporary_password': temporary_password,
        }


class ChangePasswordSerializer(serializers.Serializer):

    old_password = serializers.CharField(
        write_only=True
    )

    new_password = serializers.CharField(
        write_only=True
    )

    def validate_old_password(self, value):

        user = self.context['request'].user

        if not user.check_password(value):
            raise serializers.ValidationError(
                "Your current password is incorrect."
            )

        return value

    def validate_new_password(self, value):

        user = self.context['request'].user

        validate_password(value, user=user)

        return value



class AdminUpdateUserSerializer(serializers.Serializer):
    """
    Allows administrators to update staff and student
    account details without changing their privileges.
    """

    first_name = serializers.CharField(
        max_length=150,
        required=False
    )

    last_name = serializers.CharField(
        max_length=150,
        required=False
    )

    email = serializers.EmailField(
        required=False
    )

    is_active = serializers.BooleanField(
        required=False
    )

    def validate_email(self, value):

        user = self.instance

        if User.objects.filter(
            email__iexact=value
        ).exclude(id=user.id).exists():

            raise serializers.ValidationError(
                "This email already belongs to another account."
            )

        profile = getattr(user, 'profile', None)

        if (
            profile
            and profile.role == 'STUDENT'
            and profile.student_id
        ):

            if profile.student.email.lower() != value.lower():

                raise serializers.ValidationError(
                    "A student's account email must match "
                    "their student record email."
                )

        return value

    def validate(self, attrs):

        if not attrs:
            raise serializers.ValidationError(
                "Provide at least one field to update."
            )

        return attrs

    def update(self, instance, validated_data):

        for field, value in validated_data.items():

            setattr(instance, field, value)

        instance.save(
            update_fields=list(validated_data.keys())
        )

        return instance
