import yaml


def load_agencies(path: str) -> list[dict]:
    with open(path) as f:
        return yaml.safe_load(f)["agencies"]
