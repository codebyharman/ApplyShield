import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request, status

_REQUEST_LOG: dict[str, deque[float]] = defaultdict(deque)


def reset_rate_limits() -> None:
    """Clear rate-limit buckets (used in automated tests)."""
    _REQUEST_LOG.clear()


def rate_limit(max_requests: int = 10, window_seconds: int = 60):
    """Simple sliding-window per-IP rate limiter for auth endpoints."""

    def _dependency(request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        key = f"{request.url.path}:{client_ip}"
        now = time.monotonic()
        bucket = _REQUEST_LOG[key]

        while bucket and now - bucket[0] > window_seconds:
            bucket.popleft()

        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait before trying again.",
                headers={"Retry-After": str(window_seconds)},
            )

        bucket.append(now)

    return _dependency
