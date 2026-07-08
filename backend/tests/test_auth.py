import pytest

pytestmark = pytest.mark.django_db


def test_register_creates_user(api_client):
    resp = api_client.post("/api/auth/register", {
        "username": "newuser", "email": "n@example.com",
        "phone": "651112222", "password": "supersecret1"}, format="json")
    assert resp.status_code == 201
    assert resp.data["username"] == "newuser"
    assert resp.data["role"] == "user"          # never elevated via signup


def test_register_rejects_short_password(api_client):
    resp = api_client.post("/api/auth/register", {
        "username": "x", "password": "short"}, format="json")
    assert resp.status_code == 400


def test_login_returns_tokens(api_client, user):
    resp = api_client.post("/api/auth/login", {
        "username": "citizen", "password": "strongpass123"}, format="json")
    assert resp.status_code == 200
    assert "access" in resp.data and "refresh" in resp.data


def test_me_requires_auth(api_client):
    assert api_client.get("/api/auth/me").status_code == 401


def test_me_returns_profile(auth_client):
    resp = auth_client.get("/api/auth/me")
    assert resp.status_code == 200
    assert resp.data["username"] == "citizen"
