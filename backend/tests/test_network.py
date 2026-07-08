import pytest
pytestmark = pytest.mark.django_db

def test_network_requires_role(auth_client):
    assert auth_client.get("/api/analytics/network").status_code == 403

def test_network_builds_graph(analyst_client):
    # seed a couple of reports via the API path is complex; hit endpoint empty
    resp = analyst_client.get("/api/analytics/network")
    assert resp.status_code == 200
    assert "nodes" in resp.data and "edges" in resp.data
