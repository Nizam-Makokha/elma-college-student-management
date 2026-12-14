
from django.contrib.auth.models import User
from django.db.models import Q

from rest_framework import serializers

from courses.models import Course
from students.models import Enrollment

from .models import ClassGroup, TimetableSession


class ClassGroupSerializer(serializers.ModelSerializer):

    course_name = serializers.CharField(
        source='course.name',
        read_only=True
    )

    course_code = serializers.CharField(
        source='course.code',
        read_only=True
    )

    enrolled_count = serializers.SerializerMethodField()

    def get_enrolled_count(self, obj):
        return obj.enrollments.filter(
            status='active'
        ).count()

    def validate_course(self, value):

        if not value.status:
            if (
                self.instance is None
                or value.pk != self.instance.course_id
            ):
                raise serializers.ValidationError(
                    'Classes cannot be created for inactive courses.'
                )

        return value

    def validate_capacity(self, value):

        if self.instance:

            current_count = self.instance.enrollments.filter(
                status='active'
            ).count()

            if value < current_count:
                raise serializers.ValidationError(
                    f'This class already has {current_count} '
                    'active students. Capacity cannot be lower '
                    'than the current enrollment.'
                )

        return value

    class Meta:
        model = ClassGroup

        fields = [
            'id',
            'name',
            'code',
            'course',
            'course_name',
            'course_code',
            'capacity',
            'enrolled_count',
            'status',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'enrolled_count',
            'created_at',
            'updated_at'
        ]


class TimetableSessionSerializer(serializers.ModelSerializer):

    class_name = serializers.CharField(
        source='class_group.name',
        read_only=True
    )

    class_code = serializers.CharField(
        source='class_group.code',
        read_only=True
    )

    course_name = serializers.CharField(
        source='class_group.course.name',
        read_only=True
    )

    instructor_name = serializers.SerializerMethodField()

    def get_instructor_name(self, obj):

        full_name = obj.instructor.get_full_name()

        return full_name or obj.instructor.username

    def validate_instructor(self, value):

        if not value.is_active:
            raise serializers.ValidationError(
                'Inactive users cannot be assigned as instructors.'
            )

        # College administrators may also teach.
        if value.is_superuser:
            return value

        profile = getattr(value, 'profile', None)

        if not profile or profile.role != 'STAFF':
            raise serializers.ValidationError(
                'Only administrators and staff members '
                'can be assigned as instructors.'
            )

        if profile.must_change_password:
            raise serializers.ValidationError(
                'This staff member must complete password '
                'setup before being assigned.'
            )

        return value

    def validate(self, attrs):

        class_group = attrs.get(
            'class_group',
            self.instance.class_group if self.instance else None
        )

        day = attrs.get(
            'day',
            self.instance.day if self.instance else None
        )

        start_time = attrs.get(
            'start_time',
            self.instance.start_time if self.instance else None
        )

        end_time = attrs.get(
            'end_time',
            self.instance.end_time if self.instance else None
        )

        instructor = attrs.get(
            'instructor',
            self.instance.instructor if self.instance else None
        )

        venue = attrs.get(
            'venue',
            self.instance.venue if self.instance else None
        )

        errors = {}

        # Validate session duration.
        if (
            start_time
            and end_time
            and end_time <= start_time
        ):
            errors['end_time'] = (
                'The end time must be later than the start time.'
            )

        # Only active classes can receive new sessions.
        if class_group and class_group.status != 'active':
            if (
                self.instance is None
                or class_group.pk != self.instance.class_group_id
            ):
                errors['class_group'] = (
                    'Timetable sessions cannot be created '
                    'for inactive classes.'
                )

        if not errors and all([
            class_group,
            day,
            start_time,
            end_time,
            instructor,
            venue
        ]):

            overlapping_sessions = TimetableSession.objects.filter(
                day=day,
                start_time__lt=end_time,
                end_time__gt=start_time
            )

            # Exclude the current session during updates.
            if self.instance:
                overlapping_sessions = overlapping_sessions.exclude(
                    pk=self.instance.pk
                )

            # Prevent overlapping sessions for the same class.
            if overlapping_sessions.filter(
                class_group=class_group
            ).exists():

                errors['class_group'] = (
                    'This class already has another session '
                    'scheduled during this time.'
                )

            # Prevent instructor timetable conflicts.
            if overlapping_sessions.filter(
                instructor=instructor
            ).exists():

                errors['instructor'] = (
                    'This instructor already has another '
                    'session scheduled during this time.'
                )

            # Prevent venue booking conflicts.
            if overlapping_sessions.filter(
                venue__iexact=venue.strip()
            ).exists():

                errors['venue'] = (
                    'This venue is already occupied during '
                    'the selected time.'
                )

        if errors:
            raise serializers.ValidationError(errors)

        return attrs

    class Meta:
        model = TimetableSession

        fields = [
            'id',
            'class_group',
            'class_name',
            'class_code',
            'course_name',
            'title',
            'day',
            'start_time',
            'end_time',
            'instructor',
            'instructor_name',
            'venue',
            'session_type',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at'
        ]
