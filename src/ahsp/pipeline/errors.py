class TavilyAuthError(Exception):
    """Raised when Tavily rejects our credentials.

    A whole-scan failure, not a per-query skip: propagates out of the search
    node so `execute_scan`'s outer `except Exception` finishes the scan
    `failed` instead of reporting a hollow `completed` result.
    """


def is_tavily_auth_error(exc: Exception) -> bool:
    """True iff `exc` is a Tavily client error indicating rejected credentials.

    `langchain_tavily` raises `ValueError("Error {status_code}: {msg}")` on any
    non-200 response; 401/403 specifically mean our API key was rejected.
    """
    return isinstance(exc, ValueError) and (
        str(exc).startswith("Error 401") or str(exc).startswith("Error 403")
    )
