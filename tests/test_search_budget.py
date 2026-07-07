from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore, UsageLedger


def test_spend_enforces_limit_and_records(conn):
    ledger = UsageLedger(conn)
    sid = ScanStore(conn).create(["IMDA"])
    budget = SearchBudget(ledger, sid, per_scan_limit=2)

    assert budget.spend("q1") and budget.spend("q2")
    assert budget.remaining == 0
    assert not budget.spend("q3")
    assert ledger.month_to_date() == 2  # denied spend not recorded
