def invoke_structured(runnable, prompt):
    """Invoke a structured-output runnable, retrying once on failure."""
    try:
        return runnable.invoke(prompt)
    except Exception:
        return runnable.invoke(prompt)
