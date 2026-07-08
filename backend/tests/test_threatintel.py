import pytest
from reports.models import FraudReport, ReportStatus
from threatintel.models import BlocklistEntry
from threatintel.services import add_from_report, extract_indicator
pytestmark = pytest.mark.django_db


def test_extract_phone_and_domain():
    r1 = FraudReport(report_type="sms", content="Envoyez PIN au 677123456")
    assert extract_indicator(r1) == ("677123456", "phone")
    r2 = FraudReport(report_type="sms", content="Cliquez http://mtn-cadeau.tk/win")
    assert extract_indicator(r2) == ("mtn-cadeau.tk", "domain")


def test_add_from_report_upserts():
    r = FraudReport.objects.create(report_type="phone", content="677000111",
                                   category="fake_promo")
    e1 = add_from_report(r); assert e1.report_count == 1
    r2 = FraudReport.objects.create(report_type="phone", content="677000111")
    e2 = add_from_report(r2); assert e2.report_count == 2
    assert BlocklistEntry.objects.count() == 1


def test_check_endpoint(auth_client):
    BlocklistEntry.objects.create(value="mtn-cadeau.tk", indicator_type="domain",
                                  report_count=3, category="fake_promo")
    r = auth_client.post("/api/threat/check", {"value": "http://mtn-cadeau.tk/win"},
                         format="json")
    assert r.status_code == 200 and r.data["listed"] is True
    assert r.data["report_count"] == 3
    r2 = auth_client.post("/api/threat/check", {"value": "677999888"}, format="json")
    assert r2.data["listed"] is False


def test_intel_endpoint(auth_client):
    BlocklistEntry.objects.create(value="699112233", indicator_type="phone")
    BlocklistEntry.objects.create(value="bad.xyz", indicator_type="domain")
    r = auth_client.get("/api/threat/intel")
    assert r.status_code == 200
    assert r.data["total_indicators"] == 2
    assert r.data["phones"] == 1 and r.data["domains"] == 1


def test_verify_report_populates_blocklist(analyst_client):
    rep = FraudReport.objects.create(report_type="sms",
                                     content="Gagne! Cliquez http://scam-win.tk")
    analyst_client.patch(f"/api/reports/{rep.id}/review",
                         {"status": "verified"}, format="json")
    assert BlocklistEntry.objects.filter(value="scam-win.tk").exists()
