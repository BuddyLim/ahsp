from ahsp.store.repos import AgencyScanState


def pick_cohort(agencies: list[dict], state: AgencyScanState, size: int) -> list[dict]:
    scanned_at = state.last_scanned()
    never_scanned = [a for a in agencies if a["name"] not in scanned_at]
    previously_scanned = sorted(
        (a for a in agencies if a["name"] in scanned_at),
        key=lambda a: scanned_at[a["name"]],
    )
    return (never_scanned + previously_scanned)[:size]
