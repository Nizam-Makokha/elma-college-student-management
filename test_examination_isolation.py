
from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework.test import APIClient

from students.models import Enrollment


User = get_user_model()

admin = User.objects.get(username='HenryNizam')
staff = User.objects.get(username='test_staff_stage5')
student_a = User.objects.get(username='test_student_stage5')

student_a_record = student_a.profile.student

# Find Nelson's active or completed enrollment in a shared course.
enrollment_b = Enrollment.objects.filter(
    student__id=8,
    status__in=['active', 'completed'],
    course__enrollments__student=student_a_record,
    course__enrollments__status__in=['active', 'completed'],
).select_related('student', 'course').first()

assert enrollment_b is not None, "No shared active course enrollment found."

print('Student A:', student_a_record.name)
print('Student B:', enrollment_b.student.name)
print('Shared course:', enrollment_b.course.name)

client = APIClient(HTTP_HOST='127.0.0.1')

with transaction.atomic():

    # 1. Administrator creates an examination.
    client.force_authenticate(user=admin)

    response = client.post(
        '/api/examinations/examinations/',
        {
            'course': enrollment_b.course_id,
            'title': 'Student Isolation Security Test',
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
    print('1. CREATE EXAMINATION: PASSED')

    # 2. Schedule the examination.
    response = client.patch(
        f'/api/examinations/examinations/{examination_id}/status/',
        {'status': 'scheduled'},
        format='json'
    )

    assert response.status_code == 200, response.data
    print('2. SCHEDULE EXAMINATION: PASSED')

    # 3. Staff records a result for Nelson.
    client.force_authenticate(user=staff)

    response = client.post(
        '/api/examinations/results/',
        {
            'examination': examination_id,
            'enrollment': enrollment_b.id,
            'marks_obtained': '85.00',
        },
        format='json'
    )

    assert response.status_code == 201, response.data
    result_id = response.data['id']
    print('3. RECORD NELSON RESULT: PASSED')

    # 4. Complete the examination.
    response = client.patch(
        f'/api/examinations/examinations/{examination_id}/status/',
        {'status': 'completed'},
        format='json'
    )

    assert response.status_code == 200, response.data
    print('4. COMPLETE EXAMINATION: PASSED')

    # 5. Administrator publishes the result.
    client.force_authenticate(user=admin)

    response = client.post(
        f'/api/examinations/examinations/{examination_id}/publish/'
    )

    assert response.status_code == 200, response.data
    print('5. PUBLISH NELSON RESULT: PASSED')

    # 6. Collins attempts to retrieve Nelson's result directly.
    client.force_authenticate(user=student_a)

    response = client.get(
        f'/api/examinations/results/{result_id}/'
    )

    assert response.status_code == 404, (
        f'Expected 404 but received {response.status_code}: {response.data}'
    )

    print('6. COLLINS CANNOT ACCESS NELSON RESULT BY ID: PASSED')

    # 7. Collins checks the results list.
    response = client.get('/api/examinations/results/')

    assert response.status_code == 200, response.data

    assert not any(
        item['id'] == result_id for item in response.data
    ), "Nelson's result appeared in Collins's results list."

    print('7. COLLINS CANNOT SEE NELSON RESULT IN LIST: PASSED')

    transaction.set_rollback(True)

client.force_authenticate(user=None)

print('\nALL CROSS-STUDENT ISOLATION TESTS PASSED.')
print('Temporary test records were rolled back.')
