from typing import Required, TypedDict


class ScanState(TypedDict, total=False):
    scan_id: Required[int]
    cohort: list[dict]
    queries: list[str]
    search_results: list[dict]
    pages: list[dict]
    documents: list[dict]
    relevant: list[dict]
    findings: list[dict]
