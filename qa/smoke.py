"""Run against an isolated demo with seeded QA administrator and empty database."""
import json
import sys
import time
import urllib.error
import urllib.request
from uuid import uuid4

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3310"

def call(path, body=None, token=None, post=False, expected=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(
        base + "/api/" + path,
        data=json.dumps(body).encode() if body is not None else None,
        headers=headers,
        method="POST" if post or body is not None else "GET",
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            assert expected is None, f"Expected HTTP {expected} for {path}"
            return json.load(response)
    except urllib.error.HTTPError as error:
        if expected != error.code:
            raise

for attempt in range(60):
    try:
        assert call("health")["status"] == "ok"
        break
    except OSError:
        if attempt == 59:
            raise
        time.sleep(0.5)
with urllib.request.urlopen(base, timeout=5) as response:
    assert b"IINICIA" in response.read()

password = "QaIiniciaLocal2026"
user = {"name": "Estudiante QA", "email": f"qa-{uuid4().hex}@example.test", "password": password}
account = call("register", user)
student = call("login", user)["token"]
admin = call("login", {"email": "qa-admin@example.test", "password": password})["token"]
assert call("courses", token=student) == []
approval = f"applicants/{account['id']}/approve"
call(approval, token=student, post=True, expected=403)
assert any(item["id"] == account["id"] for item in call("applicants", token=admin))
assert call(approval, token=admin, post=True)["role"] == "student"
assert call(approval, token=admin, post=True)["role"] == "student"
assert call("courses", token=student)[0]["title"] == "Introducción a IINICIA"
call("logout", token=student, post=True)
call("me", token=student, expected=401)
print("PASS web + API: registro, sesión, permisos, matrícula repetible, consulta de curso y cierre de sesión.")
