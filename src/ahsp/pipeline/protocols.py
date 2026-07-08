"""Structural interfaces for the external collaborators the pipeline nodes depend on.

Nodes accept LangChain chat models, a Tavily search callable, and an HTTP client, but
the tests substitute lightweight fakes that don't subclass those libraries. Protocols
let both the real objects and the fakes satisfy the annotations by shape alone.
"""
from collections.abc import Callable, Mapping
from typing import Protocol, TypeVar

from pydantic import BaseModel

from ahsp.models import ProjectFinding

T = TypeVar("T", bound=BaseModel)
T_co = TypeVar("T_co", bound=BaseModel, covariant=True)


class StructuredRunnable(Protocol[T_co]):
    """A chat model already bound to an output schema; ``invoke`` returns that schema."""

    def invoke(self, prompt: str) -> T_co: ...


class StructuredLLM(Protocol):
    """A chat model that can be bound to a Pydantic schema for structured output."""

    def with_structured_output(self, schema: type[T]) -> StructuredRunnable[T]: ...


class HttpResponse(Protocol):
    # Read-only properties (covariant) so both httpx.Response and the test fakes,
    # whose concrete attribute types are subtypes, satisfy the protocol.
    @property
    def text(self) -> str: ...
    @property
    def content(self) -> bytes: ...
    @property
    def headers(self) -> Mapping[str, str]: ...

    def raise_for_status(self) -> object: ...


class HttpClient(Protocol):
    def get(self, url: str, follow_redirects: bool = ...,
            timeout: float = ...) -> HttpResponse: ...


# A Tavily-style search: a query in, a list of result dicts out.
TavilySearch = Callable[[str], list[dict]]

# Turns one relevant document into a project finding plus a needs-enrichment flag.
Extractor = Callable[[dict], tuple[ProjectFinding, bool]]
