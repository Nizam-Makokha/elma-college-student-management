
from datetime import date, time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework.test import APIClient

from students.models import Enrollment
from examinations.models import Examination, ExaminationResult


User = get_user_model()

admin = User.objects.get(username='HenryNizam')
staff = User.objects.get(username='test_staff_stage5')
student = User.objects.get(username='test_student_stage5')

student_id = student.profile.student_id

enrollment = Enrollment.objects.filter(
    student_id=student_id,
    status__in=['active', 'completed']
).first()

assert enrollment is not None, "Student has no active or completed enrollment."

course = enrollment.course

client = APIClient(HTTP_HOST='127.0.0.1')

try:
    with transaction.atomic():

        # 1. STAFF creates an examination.
        client.force_authenticate(user=staff)

        response = client.post(
            '/api/examinations/examinations/',
            {
                'course': course.id,
                'title': 'Role Permission Test',
                'exam_type': 'final',
                'exam_date': str(date.today() + timedelta(days=7)),
                'start_time': '09:00',
                'end_time': '11:00',
                'venue': 'Testing Laboratory',
                'maximum_marks': '100.00',
                'pass_marks': '50.00',
            },
            format='json'
        )

        assert response.status_code == 201, response.data
        examination_id = response.data['id']
        print('1. STAFF CREATE EXAMINATION: PASSED')

        # 2. STAFF cannot update examination details.
        response = client.patch(
            f'/api/examinations/examinations/{examination_id}/',
            {'title': 'Unauthorized Change'},
            format='json'
        )

        assert response.status_code == 403, response.data
        print('2. STAFF CANNOT UPDATE EXAMINATION: PASSED')

        # 3. STUDENT cannot create an examination.
        client.force_authenticate(user=student)

        response = client.post(
            '/api/examinations/examinations/',
            {},
            format='json'
        )

        assert response.status_code == 403, response.data
        print('3. STUDENT CANNOT CREATE EXAMINATION: PASSED')

        # 4. STAFF schedules the examination.
        client.force_authenticate(user=staff)

        response = client.patch(
            f'/api/examinations/examinations/{examination_id}/status/',
            {'status': 'scheduled'},
            format='json'
        )

        assert response.status_code == 200, response.data
        print('4. STAFF CAN SCHEDULE EXAMINATION: PASSED')

        # 5. STAFF records the student's result.
        response = client.post(
            '/api/examinations/results/',
            {
                'examination': examination_id,
                'enrollment': enrollment.id,
                'marks_obtained': '75.00',
            },
            format='json'
        )

        assert response.status_code == 201, response.data
        result_id = response.data['id']
        print('5. STAFF CAN RECORD RESULTS: PASSED')

        # 6. STAFF completes the examination.
        response = client.patch(
            f'/api/examinations/examinations/{examination_id}/status/',
            {'status': 'completed'},
            format='json'
        )

        assert response.status_code == 200, response.data
        print('6. STAFF CAN COMPLETE EXAMINATION: PASSED')

        # 7. STAFF cannot publish results.
        response = client.post(
            f'/api/examinations/examinations/{examination_id}/publish/'
        )

        assert response.status_code == 403, response.data
        print('7. STAFF CANNOT PUBLISH RESULTS: PASSED')

        # 8. STUDENT cannot see unpublished results.
        client.force_authenticate(user=student)

        response = client.get('/api/examinations/results/')

        assert response.status_code == 200, response.data
        assert not any(
            item['id'] == result_id for item in response.data
        ), response.data
        print('8. STUDENT CANNOT SEE UNPUBLISHED RESULTS: PASSED')

        # 9. ADMIN publishes results.
        client.force_authenticate(user=admin)

        response = client.post(
            f'/api/examinations/examinations/{examination_id}/publish/'
        )

        assert response.status_code == 200, response.data
        print('9. ADMIN CAN PUBLISH RESULTS: PASSED')

        # 10. STUDENT can now see their published result.
        client.force_authenticate(user=student)

        response = client.get('/api/examinations/results/')

        assert response.status_code == 200, response.data
        assert any(
            item['id'] == result_id for item in response.data
        ), response.data
        print('10. STUDENT CAN VIEW OWN PUBLISHED RESULT: PASSED')

        # 11. STUDENT cannot modify a published result.
        response = client.patch(
            f'/api/examinations/results/{result_id}/',
            {'marks_obtained': '90.00'},
            format='json'
        )

        assert response.status_code == 403, response.data
        print('11. STUDENT CANNOT MODIFY RESULTS: PASSED')

        # 12. ADMIN can view examination records.
        client.force_authenticate(user=admin)

        response = client.get('/api/examinations/examinations/')

        assert response.status_code == 200, response.data
        print('12. ADMIN CAN VIEW EXAMINATIONS: PASSED')

        transaction.set_rollback(True)

except Exception:
    raise

finally:
    client.force_authenticate(user=None)

print('\nALL EXAMINATION ROLE PERMISSION TESTS PASSED.')
print('Temporary test records were rolled back.')
