
import requests

BASE_URL = "http://127.0.0.1:8000/api"

USERNAME = input("Administrator username: ")
PASSWORD = input("Administrator password: ")

session = requests.Session()

# Authenticate
login = session.post(
    f"{BASE_URL}/accounts/login/",
    json={
        "username": USERNAME,
        "password": PASSWORD
    }
)

assert login.status_code == 200, (
    f"Login failed: {login.status_code} {login.text}"
)

access = login.json().get("access")

session.headers.update({
    "Authorization": f"Bearer {access}"
})

print("\nADMIN LOGIN: PASSED")


def test_assignment(name, enrollment_id, class_id, expected_status):
    response = session.post(
        f"{BASE_URL}/classrooms/enrollments/{enrollment_id}/assign-class/",
        json={"class_group": class_id}
    )

    passed = response.status_code == expected_status

    print(
        f"{'PASSED' if passed else 'FAILED'}: {name} "
        f"(Expected {expected_status}, received {response.status_code})"
    )

    if not passed:
        print(response.text)

    return passed


results = []

# 1. Valid assignment: Faith to Cyber Security Class A
results.append(test_assignment(
    "Valid assignment",
    2,
    1,
    200
))

# 2. Valid assignment: Amos to Cyber Security Class A
results.append(test_assignment(
    "Second valid assignment",
    3,
    1,
    200
))

# 3. Capacity: Stacy cannot join full Class A
results.append(test_assignment(
    "Capacity restriction",
    6,
    1,
    400
))

# 4. Wrong course: Faith cannot join Software Development
results.append(test_assignment(
    "Wrong course restriction",
    2,
    4,
    400
))

# 5. Inactive class restriction
results.append(test_assignment(
    "Inactive class restriction",
    6,
    3,
    400
))

# 6. Move Faith from Class A to Class B
results.append(test_assignment(
    "Move student to another class",
    2,
    2,
    200
))

# 7. Reassign Faith to Class B (same class)
results.append(test_assignment(
    "Repeat assignment to same class",
    2,
    2,
    200
))

# 8. Invalid class ID
results.append(test_assignment(
    "Invalid class restriction",
    6,
    9999,
    404
))

# 9. Invalid enrollment ID
results.append(test_assignment(
    "Invalid enrollment restriction",
    9999,
    1,
    404
))

print("\n========== FINAL RESULTS ==========")

print(f"Passed: {results.count(True)}")
print(f"Failed: {results.count(False)}")

if all(results):
    print("\nALL CLASS ASSIGNMENT TESTS PASSED")
else:
    print("\nSOME TESTS FAILED")
