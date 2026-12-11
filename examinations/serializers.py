
from rest_framework import serializers

from .models import (
    Examination,
    ExaminationResult,
    GradingScale,
)


class GradingScaleSerializer(serializers.ModelSerializer):

    class Meta:
        model = GradingScale
        fields = '__all__'
        read_only_fields = ('id',)

    def validate(self, attrs):

        minimum = attrs.get(
            'minimum_percentage',
            getattr(self.instance, 'minimum_percentage', None)
        )

        maximum = attrs.get(
            'maximum_percentage',
            getattr(self.instance, 'maximum_percentage', None)
        )

        if minimum is not None and maximum is not None:

            if minimum > maximum:
                raise serializers.ValidationError(
                    "Minimum percentage cannot exceed maximum percentage."
                )

            overlapping = GradingScale.objects.filter(
                minimum_percentage__lte=maximum,
                maximum_percentage__gte=minimum
            )

            if self.instance:
                overlapping = overlapping.exclude(
                    pk=self.instance.pk
                )

            if overlapping.exists():
                raise serializers.ValidationError(
                    "This grading range overlaps an existing grade."
                )

        return attrs


class ExaminationSerializer(serializers.ModelSerializer):

    course_name = serializers.CharField(
        source='course.name',
        read_only=True
    )

    class Meta:
        model = Examination
        fields = '__all__'
        read_only_fields = (
            'id',
            'status',
            'created_at',
            'updated_at',
        )

    def validate(self, attrs):

        maximum = attrs.get(
            'maximum_marks',
            getattr(self.instance, 'maximum_marks', None)
        )

        passing = attrs.get(
            'pass_marks',
            getattr(self.instance, 'pass_marks', None)
        )

        start = attrs.get(
            'start_time',
            getattr(self.instance, 'start_time', None)
        )

        end = attrs.get(
            'end_time',
            getattr(self.instance, 'end_time', None)
        )

        if maximum is not None and passing is not None:
            if passing > maximum:
                raise serializers.ValidationError(
                    "Pass marks cannot exceed maximum marks."
                )

        if start is not None and end is not None:
            if end <= start:
                raise serializers.ValidationError(
                    "End time must be after start time."
                )

        return attrs


class ExaminationResultSerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source='enrollment.student.name',
        read_only=True
    )

    admission_number = serializers.CharField(
        source='enrollment.student.admission_number',
        read_only=True
    )

    examination_title = serializers.CharField(
        source='examination.title',
        read_only=True
    )

    class Meta:
        model = ExaminationResult
        fields = '__all__'
        read_only_fields = (
            'id',
            'percentage',
            'grade',
            'created_at',
            'updated_at',
        )

    def validate(self, attrs):

        examination = attrs.get(
            'examination',
            getattr(self.instance, 'examination', None)
        )

        enrollment = attrs.get(
            'enrollment',
            getattr(self.instance, 'enrollment', None)
        )

        marks = attrs.get(
            'marks_obtained',
            getattr(self.instance, 'marks_obtained', None)
        )

        if examination and enrollment:

            if examination.course_id != enrollment.course_id:
                raise serializers.ValidationError(
                    "The examination course must match "
                    "the student's enrolled course."
                )

            if enrollment.status == 'cancelled':
                raise serializers.ValidationError(
                    "Cannot record results for a cancelled enrollment."
                )

            if examination.status in ['cancelled', 'published']:
                raise serializers.ValidationError(
                    "Results cannot be recorded or changed "
                    "for a cancelled or published examination."
                )

            if marks is not None:
                if marks > examination.maximum_marks:
                    raise serializers.ValidationError(
                        "Marks obtained cannot exceed maximum marks."
                    )

        return attrs
