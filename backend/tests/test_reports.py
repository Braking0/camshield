import pytest

pytestmark = pytest.mark.django_db


def _submit(client):
    return client.post("/api/reports", {
        "report_type": "sms",
        "content": "Vous avez gagne 50000 FCFA, donnez votre PIN",
        "category": "fake_promo", "region": "littoral"}, format="json")


def test_submit_requires_auth(api_client):
    assert _submit(api_client).status_code == 401


def test_submit_creates_pending_report(auth_client):
    resp = _submit(auth_client)
    assert resp.status_code == 201
    assert resp.data["status"] == "pending"          # not self-verifiable
    assert resp.data["reporter_username"] == "citizen"


def test_user_sees_only_own_reports(auth_client, analyst_client):
    _submit(auth_client)                              # citizen's report
    analyst_client.post("/api/reports", {"report_type": "url",
                        "content": "http://x.tk"}, format="json")  # analyst's
    resp = auth_client.get("/api/reports")            # citizen lists
    assert len(resp.data) == 1                        # sees only own


def test_analyst_sees_all_reports(auth_client, analyst_client):
    _submit(auth_client)
    analyst_client.post("/api/reports", {"report_type": "url",
                        "content": "http://y.tk"}, format="json")
    resp = analyst_client.get("/api/reports")         # analyst sees all
    assert len(resp.data) == 2


def test_plain_user_cannot_review(auth_client):
    rid = _submit(auth_client).data["id"]
    resp = auth_client.patch(f"/api/reports/{rid}/review",
                             {"status": "verified"}, format="json")
    assert resp.status_code == 403


def test_analyst_can_review(auth_client, analyst_client):
    rid = _submit(auth_client).data["id"]             # citizen submits
    resp = analyst_client.patch(f"/api/reports/{rid}/review",
                    {"status": "verified", "analyst_notes": "confirmed scam"},
                    format="json")                    # analyst reviews
    assert resp.status_code == 200
    detail = analyst_client.get(f"/api/reports/{rid}")
    assert detail.data["status"] == "verified"
