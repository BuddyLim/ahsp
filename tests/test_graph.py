from ahsp.pipeline.graph import build_graph

NODE_NAMES = ["plan_queries", "search", "fetch_extract", "dedupe",
              "relevance_filter", "distill", "merge_projects"]


def test_graph_runs_nodes_in_order():
    calls = []

    def node(name):
        def run(state):
            calls.append(name)
            return {}
        return run

    graph = build_graph({name: node(name) for name in NODE_NAMES})
    graph.invoke({"scan_id": 1, "cohort": []})
    assert calls == NODE_NAMES
