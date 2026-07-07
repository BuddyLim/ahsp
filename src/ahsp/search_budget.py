from ahsp.store.repos import UsageLedger


class SearchBudget:
    """Per-scan Tavily credit budget; every allowed spend is recorded in the ledger."""

    def __init__(self, ledger: UsageLedger, scan_id: int, per_scan_limit: int):
        self._ledger = ledger
        self._scan_id = scan_id
        self._limit = per_scan_limit
        self._spent = 0

    def spend(self, query: str, credits: int = 1) -> bool:
        if self._spent + credits > self._limit:
            return False
        self._ledger.record(self._scan_id, query, credits)
        self._spent += credits
        return True

    @property
    def remaining(self) -> int:
        return self._limit - self._spent
