import pytest

from ahsp.store.repos import AgencyScanState, ScanStore, UsageLedger


def test_scan_lifecycle(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA", "MOH"])
    assert scans.any_running()
    scans.increment(sid, "pages_fetched")
    scans.increment(sid, "pages_fetched")
    scans.add_error(sid, "fetch failed: https://x")
    scans.finish(sid, "completed")

    got = scans.get(sid)
    assert got is not None
    assert got["cohort"] == ["IMDA", "MOH"]
    assert got["pages_fetched"] == 2
    assert got["errors"] == ["fetch failed: https://x"]
    assert got["status"] == "completed" and got["finished_at"]
    assert not scans.any_running()
    with pytest.raises(ValueError):
        scans.increment(sid, "id")  # not a counter


def test_usage_ledger(conn):
    ledger = UsageLedger(conn)
    assert ledger.month_to_date() == 0
    ledger.record(None, "IMDA AI initiative")
    ledger.record(None, "MOH AI pilot", credits=2)
    assert ledger.month_to_date() == 3


def test_agency_state(conn):
    state = AgencyScanState(conn)
    assert state.last_scanned() == {}
    state.mark_scanned(["IMDA", "MOH"])
    assert set(state.last_scanned()) == {"IMDA", "MOH"}
