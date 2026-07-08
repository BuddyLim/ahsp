import re

import yaml


def load_agencies(path: str) -> list[dict]:
    with open(path) as f:
        return yaml.safe_load(f)["agencies"]


def _norm(name: str) -> str:
    """Normalize an agency name for comparison: lowercase, drop parentheticals and
    the word 'singapore', collapse punctuation/whitespace, and treat '&' as 'and'."""
    text = name.lower().replace("&", "and")
    text = re.sub(r"\([^)]*\)", " ", text)      # drop "(HTX)", "(Singapore)", ...
    text = re.sub(r"[^a-z0-9 ]", " ", text)       # non-alnum -> space
    text = re.sub(r"\bsingapore\b", " ", text)
    return " ".join(text.split())


def canonicalize_agency(name: str, agencies: list[dict]) -> str:
    """Map a free-text agency name to the seed list's canonical `name`.

    Returns the seed agency's canonical name when `name` matches its name or an
    alias (after normalization, or via a single unambiguous parenthetical alias);
    otherwise returns `name.strip()` unchanged. Multi-agency and unknown agencies
    are left as written.
    """
    if not agencies:
        return name.strip()
    target = _norm(name)
    if target:
        for agency in agencies:
            keys = {_norm(agency["name"])} | {_norm(alias) for alias in agency["aliases"]}
            if target in keys:
                return agency["name"]
    parens = [p.strip().lower() for p in re.findall(r"\(([^)]*)\)", name)]
    if len(parens) == 1:  # exactly one parenthetical alias — unambiguous
        for agency in agencies:
            if parens[0] in {alias.lower() for alias in agency["aliases"]}:
                return agency["name"]
    return name.strip()
