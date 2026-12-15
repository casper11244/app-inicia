"""Verifica que el portal abra el curso de una cuenta de pruebas ya inscrita."""
import http.cookiejar
import json
import os
import urllib.request
from urllib.parse import urlsplit

base = os.getenv("PORTAL_URL", "http://127.0.0.1:3410")
def request(path, payload=None, session=None):
    headers = {"Content-Type": "application/json"}
    if session:
        headers["Authorization"] = "Bearer " + session
    body = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(base + "/api/" + path, data=body, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as response:
        return json.load(response)

account = request("login", {"email": os.environ["TEST_EMAIL"], "password": os.environ["TEST_PASSWORD"]})
token = account["token"]
try:
    courses = request("courses", session=token)
    assert courses and courses[0]["url"], "Se requiere una cuenta con matrícula real"
    course = courses[0]
    entry = request(f"courses/{course['id']}/enter", {}, token)
    browser = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    with browser.open(entry["url"], timeout=30) as page:
        html = page.read().decode()
        assert urlsplit(page.geturl()).path.endswith("/course/view.php")
        assert course["title"] in html and account["user"]["name"] in html
    print("PASS · Moodle REST y acceso mediante clave de un solo uso ·", course["title"])
finally:
    request("logout", {}, token)
