import pytest

from ahsp.settings import Settings
from ahsp.store.db import connect


@pytest.fixture
def conn(tmp_path):
    c = connect(str(tmp_path / "test.db"))
    yield c
    c.close()


def make_settings(**overrides) -> Settings:
    """Settings that skip .env — hermetic for tests."""
    return Settings(_env_file=None, **overrides)  # type: ignore[call-arg]
