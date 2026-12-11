
from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework.test import APIClient

from courses.models import Course
from students.models import Enrollment
from examinations.models import ExaminationResult


User = get_user_model()
admin = User.objects.filter(is_superuser=True).first()

assert admin is not None, "Administrator account not found."

course = Course.objects.get(id=5)
enrollment = Enrollment.objects.get(id=2)

client = APIClient()
client.force_authenticate(user=admin)

try:
    with transaction.atomic():

        # 1. Create examination
        response = client.post(
            '/api/examinations/examinations/',
            {
                'course': course.id,
                'title': 'API Workflow Test - Cyber Security',
                'exam_type': 'final',
                'exam_date': date.today().isoformat(),
                'start_time': '09:00:00',
                'end_time': '11:00:00',
                'venue': 'Computer Laboratory',
                'maximum_marks': '100.00',
                'pass_marks': '50.00',
            },
            format='json',
            HTTP_HOST='127.0.0.1'
        )

        print("1. CREATE:", response.status_code, response.data)
        assert response.status_code == 201, "Examination creation failed."

        exam_id = response.data['id']

        # 2. Schedule examination
        response = client.patch(
            f'/api/examinations/examinations/{exam_id}/status/',
            {'status': 'scheduled'},
            format='json',
            HTTP_HOST='127.0.0.1'
        )

        print("2. SCHEDULE:", response.status_code, response.data)
        assert response.status_code == 200, "Scheduling failed."

        # 3. Record student marks
        response = client.post(
            '/api/examinations/results/',
            {
                'examination': exam_id,
                'enrollment': enrollment.id,
                'marks_obtained': '75.00',
            },
            format='json',
            HTTP_HOST='127.0.0.1'
        )

        print("3. RECORD RESULT:", response.status_code, response.data)
        assert response.status_code == 201, "Recording result failed."

        result = ExaminationResult.objects.get(id=response.data['id'])

        # 4. Verify automatic calculation
        print("4. STUDENT:", enrollment.student.name)
        print("   MARKS:", result.marks_obtained)
        print("   PERCENTAGE:", result.percentage)
        print("   GRADE:", result.grade)

        assert result.percentage == Decimal('75.00')
        assert result.grade == 'Distinction'

        # 5. Complete examination
        response = client.patch(
            f'/api/examinations/examinations/{exam_id}/status/',
            {'status': 'completed'},
            format='json',
            HTTP_HOST='127.0.0.1'
        )

        print("5. COMPLETE:", response.status_code, response.data)
        assert response.status_code == 200, "Completion failed."

        # 6. Publish results
        response = client.post(
            f'/api/examinations/examinations/{exam_id}/publish/',
            {},
            format='json',
            HTTP_HOST='127.0.0.1'
        )

        print("6. PUBLISH:", response.status_code, response.data)
        assert response.status_code == 200, "Publishing failed."

        print("ALL EXAMINATION API TESTS PASSED.")

        # Roll back test records.
        transaction.set_rollback(True)

except Exception as error:
    print("TEST FAILED:", str(error))
    raise

print("Test records were rolled back.")
