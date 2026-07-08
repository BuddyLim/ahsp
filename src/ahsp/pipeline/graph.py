from functools import partial
from typing import cast

import httpx
from langchain.chat_models import init_chat_model
from langchain_tavily import TavilySearch
from langgraph.graph import END, START, StateGraph

from ahsp.config import load_agencies
from ahsp.pipeline import dedupe as dedupe_mod
from ahsp.pipeline import fetch_extract as fetch_mod
from ahsp.pipeline import merge as merge_mod
from ahsp.pipeline import plan_queries as plan_mod
from ahsp.pipeline import relevance as relevance_mod
from ahsp.pipeline import search as search_mod
from ahsp.pipeline.distill import FollowupSearch, distill, make_extractor
from ahsp.pipeline.protocols import HttpClient, StructuredLLM
from ahsp.pipeline.state import ScanState
from ahsp.search_budget import SearchBudget
from ahsp.settings import Settings
from ahsp.store.db import connect
from ahsp.store.repos import (
    AgencyScanState,
    DocumentStore,
    ProjectStore,
    ScanStore,
    UsageLedger,
)

# Realistic UA — the default python-httpx UA is 403'd by many news/reference sites.
BROWSER_USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/122.0 Safari/537.36"
)

NODE_ORDER = [
    "plan_queries",
    "search",
    "fetch_extract",
    "dedupe",
    "relevance_filter",
    "distill",
    "merge_projects",
]


def build_graph(nodes: dict):
    graph = StateGraph(ScanState)
    for name in NODE_ORDER:
        graph.add_node(name, nodes[name])
    graph.add_edge(START, NODE_ORDER[0])
    for current, following in zip(NODE_ORDER, NODE_ORDER[1:]):
        graph.add_edge(current, following)
    graph.add_edge(NODE_ORDER[-1], END)
    return graph.compile()


def execute_scan(scan_id: int, cohort: list[dict], settings: Settings) -> None:
    conn = connect(settings.db_path)
    scans = ScanStore(conn)
    try:
        documents = DocumentStore(conn)
        projects = ProjectStore(conn)
        agencies = load_agencies(settings.agencies_path)
        budget = SearchBudget(
            UsageLedger(conn), scan_id, settings.tavily_budget_per_scan
        )

        # LangChain / httpx expose looser interfaces than the pipeline consumes;
        # cast to the narrow structural types the nodes actually depend on.
        base_llm = cast(StructuredLLM, init_chat_model(settings.model))
        filter_llm = cast(StructuredLLM, init_chat_model(settings.filter_model))
        distill_llm = cast(StructuredLLM, init_chat_model(settings.distill_model))

        tavily_client = TavilySearch(max_results=5, search_depth="basic")
        tavily = lambda query: tavily_client.invoke({"query": query})["results"]
        followup = FollowupSearch(tavily, budget, settings.distill_max_followups)
        http = cast(HttpClient, httpx.Client(headers={"User-Agent": BROWSER_USER_AGENT}))

        graph = build_graph(
            {
                "plan_queries": partial(plan_mod.plan_queries, llm=base_llm),
                "search": partial(
                    search_mod.search, tavily=tavily, budget=budget, scans=scans
                ),
                "fetch_extract": partial(
                    fetch_mod.fetch_extract, documents=documents, scans=scans, http=http
                ),
                "dedupe": partial(dedupe_mod.dedupe, documents=documents, scans=scans),
                "relevance_filter": partial(
                    relevance_mod.relevance_filter, llm=filter_llm, scans=scans
                ),
                "distill": partial(
                    distill,
                    extractor=make_extractor(distill_llm, followup),
                    scans=scans,
                ),
                "merge_projects": partial(
                    merge_mod.merge_projects,
                    llm=distill_llm,
                    projects=projects,
                    scans=scans,
                    agencies=agencies,
                ),
            }
        )
        graph.invoke({"scan_id": scan_id, "cohort": cohort})
        AgencyScanState(conn).mark_scanned([a["name"] for a in cohort])
        scans.finish(scan_id, "completed")
    except Exception as exc:
        scans.add_error(scan_id, f"scan failed: {exc}")
        scans.finish(scan_id, "failed")
    finally:
        conn.close()
