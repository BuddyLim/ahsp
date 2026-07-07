from ahsp.config import load_agencies
from ahsp.rotation import pick_cohort
from ahsp.store.repos import AgencyScanState


def test_load_agencies_from_repo_config():
    agencies = load_agencies("config/agencies.yaml")
    assert len(agencies) == 15
    assert {"name", "aliases", "homepage"} <= set(agencies[0])


def test_pick_cohort_prefers_never_scanned_then_stalest(conn):
    agencies = [{"name": n, "aliases": [], "homepage": ""} for n in ["A", "B", "C", "D"]]
    state = AgencyScanState(conn)
    state.mark_scanned(["A"])
    conn.execute("UPDATE agency_scan_state SET last_scanned_at = '2026-01-01 00:00:00' "
                 "WHERE agency = 'A'")
    state.mark_scanned(["B"])

    cohort = pick_cohort(agencies, state, size=3)
    assert [a["name"] for a in cohort] == ["C", "D", "A"]
