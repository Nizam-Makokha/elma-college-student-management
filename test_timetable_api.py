
import requests

BASE_URL = "http://127.0.0.1:8000/api"

ADMIN_USERNAME = "HenryNizam"

admin_password = input("Administrator password: ")

CLASS_A = 1
CLASS_B = 2

DAY = "monday"

def login(username, password):
    response = requests.post(
        f"{BASE_URL}/accounts/login/",
        json={
            "username": username,
            "password": password
        }
    )

    if response.status_code != 200:
        print(f"Login failed for {username}: {response.status_code}")
        return None

    return {
        "Authorization": f"Bearer {response.json()['access']}"
    }


def test(name, response, expected):
    if response.status_code == expected:
        print(f"PASSED: {name}")
    else:
        print(
            f"FAILED: {name} "
            f"(Expected {expected}, received {response.status_code})"
        )
        try:
            print(response.json())
        except Exception:
            print(response.text[:500])


print("\n========== LOGIN TESTS ==========")

admin_headers = login(ADMIN_USERNAME, admin_password)

if not admin_headers:
    raise SystemExit("Administrator login failed.")

staff_headers = login("test_staff_stage5", input("Staff password: "))
student_headers = login("test_student_stage5", input("Student password: "))

if not staff_headers or not student_headers:
    raise SystemExit("Staff or student login failed.")

print("Administrator login: PASSED")
print("Staff login: PASSED")
print("Student login: PASSED")


print("\n========== TIMETABLE CREATION TESTS ==========")

# 1. Valid session
valid_session = {
    "class_group": CLASS_A,
    "title": "Cyber Security Lecture",
    "day": DAY,
    "start_time": "08:00:00",
    "end_time": "10:00:00",
    "instructor": 2,
    "venue": "Computer Lab 1",
    "session_type": "lecture"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=valid_session,
    headers=admin_headers
)

test("Create valid timetable session", response, 201)

session_id = None

if response.status_code == 201:
    session_id = response.json().get("id")


# 2. Invalid time range
invalid_time = {
    **valid_session,
    "title": "Invalid Time Session",
    "start_time": "11:00:00",
    "end_time": "09:00:00",
    "venue": "Room 2"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=invalid_time,
    headers=admin_headers
)

test("Reject end time before start time", response, 400)


# 3. Overlapping session for same class
same_class_overlap = {
    **valid_session,
    "title": "Overlapping Class Session",
    "start_time": "09:00:00",
    "end_time": "11:00:00",
    "instructor": 4,
    "venue": "Room 2"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=same_class_overlap,
    headers=admin_headers
)

test("Prevent overlapping sessions for same class", response, 400)


# 4. Instructor conflict
instructor_conflict = {
    **valid_session,
    "class_group": CLASS_B,
    "title": "Instructor Conflict Session",
    "start_time": "09:00:00",
    "end_time": "11:00:00",
    "venue": "Room 3"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=instructor_conflict,
    headers=admin_headers
)

test("Prevent instructor scheduling conflict", response, 400)


# 5. Venue conflict
venue_conflict = {
    **valid_session,
    "class_group": CLASS_B,
    "title": "Venue Conflict Session",
    "start_time": "09:00:00",
    "end_time": "11:00:00",
    "instructor": 4,
    "venue": "Computer Lab 1"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=venue_conflict,
    headers=admin_headers
)

test("Prevent venue scheduling conflict", response, 400)


# 6. Back-to-back sessions should be allowed
back_to_back = {
    **valid_session,
    "title": "Back To Back Session",
    "start_time": "10:00:00",
    "end_time": "12:00:00",
    "instructor": 4,
    "venue": "Computer Lab 1"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=back_to_back,
    headers=admin_headers
)

test("Allow back-to-back sessions", response, 201)


print("\n========== PERMISSION TESTS ==========")

# 7. Staff can create sessions
staff_session = {
    **valid_session,
    "title": "Staff Created Session",
    "class_group": CLASS_B,
    "start_time": "13:00:00",
    "end_time": "14:00:00",
    "instructor": 4,
    "venue": "Room 4"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=staff_session,
    headers=staff_headers
)

test("Staff can create timetable session", response, 201)


# 8. Student cannot create sessions
response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=staff_session,
    headers=student_headers
)

test("Student cannot create timetable session", response, 403)


# 9. Student can view timetable
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/",
    headers=student_headers
)

test("Student can view timetable endpoint", response, 200)


# 10. Staff can view timetable
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/",
    headers=staff_headers
)

test("Staff can view timetable", response, 200)


# 11. Administrator can view timetable
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/",
    headers=admin_headers
)

test("Administrator can view timetable", response, 200)


print("\n========== FINAL RESULTS ==========")
print("Review the results above before proceeding.")
