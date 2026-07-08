from typing import TypeVar

from pydantic import BaseModel

from ahsp.pipeline.protocols import StructuredRunnable

T = TypeVar("T", bound=BaseModel)


def invoke_structured(runnable: StructuredRunnable[T], prompt: str) -> T:
    """Invoke a structured-output runnable, retrying once on failure."""
    try:
        return runnable.invoke(prompt)
    except Exception:
        return runnable.invoke(prompt)
