from ahsp.config import canonicalize_agency, load_agencies
from ahsp.rotation import pick_cohort
from ahsp.store.repos import AgencyScanState


def test_load_agencies_from_repo_config():
    agencies = load_agencies("config/agencies.yaml")
    assert len(agencies) == 15
    assert {"name", "aliases", "homepage"} <= set(agencies[0])


AGENCIES = [
    {"name": "Home Team Science and Technology Agency", "aliases": ["HTX"], "homepage": ""},
    {"name": "Monetary Authority of Singapore", "aliases": ["MAS"], "homepage": ""},
    {"name": "Ministry of Education", "aliases": ["MOE"], "homepage": ""},
    {"name": "Government Technology Agency", "aliases": ["GovTech"], "homepage": ""},
]


def test_canonicalize_collapses_spelling_variants():
    assert canonicalize_agency("Home Team Science and Technology Agency (HTX)", AGENCIES) \
        == "Home Team Science and Technology Agency"
    assert canonicalize_agency("Home Team Science & Technology Agency (HTX)", AGENCIES) \
        == "Home Team Science and Technology Agency"
    assert canonicalize_agency("Monetary Authority of Singapore (MAS)", AGENCIES) \
        == "Monetary Authority of Singapore"
    assert canonicalize_agency("Ministry of Education (Singapore)", AGENCIES) \
        == "Ministry of Education"


def test_canonicalize_leaves_unknown_and_multiagency_untouched():
    # multi-agency (two parentheticals) stays raw
    assert canonicalize_agency("Ministry of Education (MOE) / Government Technology Agency (GovTech)", AGENCIES) \
        == "Ministry of Education (MOE) / Government Technology Agency (GovTech)"
    # unknown agency stays raw (trimmed)
    assert canonicalize_agency("  Some Unlisted Board  ", AGENCIES) == "Some Unlisted Board"
    # no seed list -> passthrough
    assert canonicalize_agency("Ministry of Health (MOH)", []) == "Ministry of Health (MOH)"


def test_pick_cohort_prefers_never_scanned_then_stalest(conn):
    agencies = [{"name": n, "aliases": [], "homepage": ""} for n in ["A", "B", "C", "D"]]
    state = AgencyScanState(conn)
    state.mark_scanned(["A"])
    conn.execute("UPDATE agency_scan_state SET last_scanned_at = '2026-01-01 00:00:00' "
                 "WHERE agency = 'A'")
    state.mark_scanned(["B"])

    cohort = pick_cohort(agencies, state, size=3)
    assert [a["name"] for a in cohort] == ["C", "D", "A"]
