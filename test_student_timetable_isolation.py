
import requests

BASE_URL = "http://127.0.0.1:8000/api"

username = "test_student_stage5"
password = input("Student password: ")

login_response = requests.post(
    f"{BASE_URL}/accounts/login/",
    json={
        "username": username,
        "password": password
    }
)

if login_response.status_code != 200:
    print("Student login failed:", login_response.status_code)
    print(login_response.text)
    raise SystemExit()

headers = {
    "Authorization": f"Bearer {login_response.json()['access']}"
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


print("\n========== STUDENT TIMETABLE ISOLATION ==========")

# 1. Student timetable list
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/",
    headers=headers
)

test("Student can view assigned timetable", response, 200)

if response.status_code == 200:
    records = response.json()
    if isinstance(records, dict):
        records = records.get("results", [])

    visible_classes = {
        item.get("class_group") for item in records
    }

    if visible_classes == {1}:
        print("PASSED: Student sees only Class A sessions")
    else:
        print("FAILED: Unexpected class IDs:", visible_classes)


# 2. Student can access own class session
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/1/",
    headers=headers
)

test("Student can access assigned class session", response, 200)


# 3. Student cannot access another class session
response = requests.get(
    f"{BASE_URL}/classrooms/sessions/3/",
    headers=headers
)

test("Student cannot access another class session", response, 404)


# 4. Student cannot create sessions
payload = {
    "class_group": 1,
    "title": "Unauthorized Student Session",
    "day": "tuesday",
    "start_time": "15:00:00",
    "end_time": "16:00:00",
    "instructor": 2,
    "venue": "Room 9",
    "session_type": "lecture"
}

response = requests.post(
    f"{BASE_URL}/classrooms/sessions/",
    json=payload,
    headers=headers
)

test("Student cannot create timetable sessions", response, 403)


# 5. Student cannot update sessions
response = requests.patch(
    f"{BASE_URL}/classrooms/sessions/1/",
    json={"title": "Unauthorized Update"},
    headers=headers
)

test("Student cannot update timetable sessions", response, 403)


# 6. Student cannot delete sessions
response = requests.delete(
    f"{BASE_URL}/classrooms/sessions/1/",
    headers=headers
)

test("Student cannot delete timetable sessions", response, 403)


print("\n========== ISOLATION TESTS COMPLETED ==========")

