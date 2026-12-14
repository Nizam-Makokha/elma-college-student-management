
import requests

BASE_URL = "http://127.0.0.1:8000/api"

def login(username, password):
    response = requests.post(
        f"{BASE_URL}/accounts/login/",
        json={"username": username, "password": password}
    )

    if response.status_code != 200:
        print(f"Login failed: {username} ({response.status_code})")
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
            f"(Expected {expected}, got {response.status_code})"
        )
        try:
            print(response.json())
        except Exception:
            print(response.text[:300])


print("========== LOGIN ==========")

admin = login("HenryNizam", input("Administrator password: "))
staff = login("test_staff_stage5", input("Staff password: "))
student = login("test_student_stage5", input("Student password: "))

if not admin or not staff or not student:
    raise SystemExit("Login failed. Stopping tests.")

print("All three logins successful.")


print("\n========== FILTER TESTS ==========")

response = requests.get(
    f"{BASE_URL}/classrooms/sessions/?class_group=1",
    headers=admin
)
test("Filter sessions by class", response, 200)

if response.status_code == 200:
    records = response.json()
    if isinstance(records, dict):
        records = records.get("results", [])

    if all(item.get("class_group") == 1 for item in records):
        print("PASSED: Class filter returns only class 1 sessions")
    else:
        print("FAILED: Class filter returned unrelated sessions")

response = requests.get(
    f"{BASE_URL}/classrooms/sessions/?day=monday",
    headers=admin
)
test("Filter sessions by day", response, 200)

if response.status_code == 200:
    records = response.json()
    if isinstance(records, dict):
        records = records.get("results", [])

    if all(item.get("day") == "monday" for item in records):
        print("PASSED: Day filter returns only Monday sessions")
    else:
        print("FAILED: Day filter returned unrelated sessions")


print("\n========== DETAIL ACCESS TESTS ==========")

# Existing session ID 1
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/1/",
    headers=student
)
test("Student can access session detail endpoint", response, 200)

response = requests.get(
    f"{BASE_URL}/classrooms/sessions/1/",
    headers=staff
)
test("Staff can access session detail", response, 200)

response = requests.get(
    f"{BASE_URL}/classrooms/sessions/1/",
    headers=admin
)
test("Administrator can access session detail", response, 200)


print("\n========== UPDATE PERMISSIONS ==========")

update_data = {
    "title": "Updated Cyber Security Lecture",
    "class_group": 1,
    "day": "monday",
    "start_time": "08:00:00",
    "end_time": "10:00:00",
    "instructor": 2,
    "venue": "Computer Lab 1",
    "session_type": "lecture"
}

response = requests.patch(
    f"{BASE_URL}/classrooms/sessions/1/",
    json={"title": "Staff Unauthorized Update"},
    headers=staff
)
test("Staff cannot update session", response, 403)

response = requests.patch(
    f"{BASE_URL}/classrooms/sessions/1/",
    json={"title": "Student Unauthorized Update"},
    headers=student
)
test("Student cannot update session", response, 403)

response = requests.patch(
    f"{BASE_URL}/classrooms/sessions/1/",
    json={"title": "Cyber Security Lecture"},
    headers=admin
)
test("Administrator can update session", response, 200)


print("\n========== DELETE PERMISSIONS ==========")

response = requests.delete(
    f"{BASE_URL}/classrooms/sessions/3/",
    headers=staff
)
test("Staff cannot delete session", response, 403)

response = requests.delete(
    f"{BASE_URL}/classrooms/sessions/3/",
    headers=student
)
test("Student cannot delete session", response, 403)


print("\n========== INACTIVE CLASS TEST ==========")

inactive_session = {
    "class_group": 3,
    "title": "Inactive Class Session",
    "day": "tuesday",
    "start_time": "09:00:00",
    "end_time": "10:00:00",
    "instructor": 2,
    "venue": "Room 5",
    "session_type": "lecture"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=inactive_session,
    headers=admin
)
test("Reject timetable session for inactive class", response, 400)


print("\n========== STUDENT LIST ACCESS ==========")

response = requests.get(
    f"{BASE_URL}/classrooms/sessions/",
    headers=student
)
test("Student timetable list endpoint", response, 200)

if response.status_code == 200:
    records = response.json()
    if isinstance(records, dict):
        records = records.get("results", [])

    print("Student-visible session count:", len(records))
    print("Note: This student currently has no class assignment.")


print("\n========== TESTS COMPLETED ==========")
