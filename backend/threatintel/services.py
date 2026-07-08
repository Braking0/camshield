import re

_PHONE = re.compile(r"(?:\+?237)?[\s-]?(6\d{2}[\s-]?\d{2}[\s-]?\d{2}[\s-]?\d{2})")
_DOMAIN = re.compile(r"https?://([^/\s]+)")


def extract_indicator(report):
    """Pull a (value, type) indicator from a report, or (None, None)."""
    text = report.content or ""
    m = _DOMAIN.search(text)
    if m:
        return m.group(1).lower().replace("www.", ""), "domain"
    m = _PHONE.search(text)
    if m:
        return re.sub(r"[\s-]", "", m.group(1)), "phone"
    if report.report_type == "phone":
        digits = re.sub(r"\D", "", text)
        if len(digits) >= 8:
            return digits, "phone"
    return None, None


def add_from_report(report):
    """Upsert a verified report's indicator into the blocklist."""
    from .models import BlocklistEntry
    value, itype = extract_indicator(report)
    if not value:
        return None
    entry, created = BlocklistEntry.objects.get_or_create(
        value=value,
        defaults={"indicator_type": itype, "category": report.category,
                  "region": report.region},
    )
    if not created:
        entry.report_count += 1
        if report.category and not entry.category:
            entry.category = report.category
        entry.save(update_fields=["report_count", "category", "last_seen"])
    return entry
