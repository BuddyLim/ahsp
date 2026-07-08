from ahsp.pipeline.errors import TavilyAuthError, is_tavily_auth_error
from ahsp.pipeline.protocols import TavilySearch
from ahsp.pipeline.state import ScanState
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore


def search(state: ScanState, tavily: TavilySearch, budget: SearchBudget,
           scans: ScanStore) -> dict:
    results, seen_urls = [], set()
    for query in state.get("queries", []):
        if not budget.spend(query):
            break
        scans.increment(state["scan_id"], "queries_run")
        try:
            hits = tavily(query)
        except Exception as exc:
            if is_tavily_auth_error(exc):
                raise TavilyAuthError(str(exc)) from exc
            scans.add_error(state["scan_id"], f"search failed: {query}: {exc}")
            continue
        for hit in hits:
            if hit["url"] not in seen_urls:
                seen_urls.add(hit["url"])
                results.append({"url": hit["url"], "title": hit.get("title", "")})
    return {"search_results": results}
