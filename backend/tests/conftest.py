import pytest
from app.core.rate_limit import reset_rate_limits


@pytest.fixture(autouse=True)
def clear_rate_limit_buckets():
    reset_rate_limits()
    yield
    reset_rate_limits()
