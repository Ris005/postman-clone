"""The request runner / proxy.

Responsibilities
----------------
1. Resolve ``{{variable}}`` references against a flat variable map.
2. Assemble a real outbound HTTP request (url + query, headers, auth, body).
3. Execute it with ``httpx`` and capture status / timing / size / headers / body.
4. Degrade gracefully on timeouts, connection errors and invalid URLs.

The runner is intentionally pure: it takes a request spec + variable map and
returns a plain ``dict``. Persisting to history is the router's job.
"""

import base64
import re
import time
from typing import Optional
from urllib.parse import urlsplit, urlunsplit

import httpx

from .schemas import RequestSpec

# {{ var }}  /  {{var}}  — the inner token may not contain whitespace or braces.
_VAR_PATTERN = re.compile(r"\{\{\s*([^}\s]+)\s*\}\}")

DEFAULT_TIMEOUT = 30.0
# Cap the body we hand back to the browser so a giant download can't OOM the tab.
MAX_BODY_CHARS = 5_000_000

_BODY_CONTENT_TYPES = {
    "json": "application/json",
    "xml": "application/xml",
    "html": "text/html",
    "text": "text/plain",
}


def resolve_variables(text: Optional[str], variables: dict[str, str]) -> str:
    """Substitute every ``{{key}}`` in *text* with its value.

    Unknown variables are left untouched (matching Postman, which simply leaves
    the unresolved token in place).
    """
    if not text or "{{" not in text:
        return text or ""

    def _replace(match: re.Match) -> str:
        key = match.group(1)
        return variables.get(key, match.group(0))

    return _VAR_PATTERN.sub(_replace, text)


def _resolved_pairs(
    items: list, variables: dict[str, str]
) -> list[tuple[str, str]]:
    """Resolve a key/value list to (key, value) tuples, dropping disabled/empty keys."""
    pairs: list[tuple[str, str]] = []
    for item in items or []:
        if not item.enabled:
            continue
        key = resolve_variables(item.key, variables).strip()
        if not key:
            continue
        pairs.append((key, resolve_variables(item.value, variables)))
    return pairs


def _has_header(headers: dict[str, str], name: str) -> bool:
    return any(h.lower() == name.lower() for h in headers)


def execute_request(
    spec: RequestSpec,
    variables: dict[str, str],
    timeout: float = DEFAULT_TIMEOUT,
) -> dict:
    """Run *spec* and return a RunResponse-shaped dict (never raises)."""
    result = {
        "success": False,
        "status_code": None,
        "status_text": None,
        "response_time_ms": None,
        "response_size": None,
        "headers": [],
        "body": None,
        "content_type": None,
        "resolved_url": None,
        "error": None,
    }

    # ----- URL + query params ------------------------------------------------ #
    resolved_url = resolve_variables(spec.url, variables).strip()
    if resolved_url and "://" not in resolved_url:
        resolved_url = "https://" + resolved_url
    if not resolved_url:
        result["error"] = "Request URL is required."
        return result

    param_pairs = _resolved_pairs(spec.params, variables)
    if param_pairs:
        # The params table is authoritative; strip the URL's own query and let
        # httpx rebuild it from the (resolved, enabled) table entries.
        parts = urlsplit(resolved_url)
        base_url = urlunsplit((parts.scheme, parts.netloc, parts.path, "", parts.fragment))
        request_params: Optional[list] = param_pairs
    else:
        base_url = resolved_url
        request_params = None
    result["resolved_url"] = base_url

    # ----- Headers + auth ---------------------------------------------------- #
    headers: dict[str, str] = {}
    for key, value in _resolved_pairs(spec.headers, variables):
        headers[key] = value

    if spec.auth_type == "bearer":
        token = resolve_variables(spec.auth.get("token", ""), variables)
        if token:
            headers["Authorization"] = f"Bearer {token}"
    elif spec.auth_type == "basic":
        username = resolve_variables(spec.auth.get("username", ""), variables)
        password = resolve_variables(spec.auth.get("password", ""), variables)
        encoded = base64.b64encode(f"{username}:{password}".encode()).decode()
        headers["Authorization"] = f"Basic {encoded}"

    # ----- Body -------------------------------------------------------------- #
    content = None
    data = None
    files = None

    if spec.body_mode == "raw" and spec.body_raw:
        content = resolve_variables(spec.body_raw, variables).encode("utf-8")
        if not _has_header(headers, "content-type"):
            headers["Content-Type"] = _BODY_CONTENT_TYPES.get(
                spec.body_raw_language, "text/plain"
            )
    elif spec.body_mode == "x-www-form-urlencoded":
        data = _resolved_pairs(spec.body_urlencoded, variables)
    elif spec.body_mode == "form-data":
        pairs = _resolved_pairs(spec.body_form_data, variables)
        # (None, value) tells httpx these are plain multipart text fields.
        files = [(key, (None, value)) for key, value in pairs] or None

    # ----- Execute ----------------------------------------------------------- #
    start = time.perf_counter()
    try:
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            response = client.request(
                spec.method.upper(),
                base_url,
                params=request_params,
                headers=headers or None,
                content=content,
                data=data,
                files=files,
            )
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        body_bytes = response.content
        body_text = response.text
        if len(body_text) > MAX_BODY_CHARS:
            body_text = body_text[:MAX_BODY_CHARS] + "\n…[response truncated]"

        result.update(
            success=True,
            status_code=response.status_code,
            status_text=response.reason_phrase,
            response_time_ms=elapsed_ms,
            response_size=len(body_bytes),
            headers=[{"key": k, "value": v} for k, v in response.headers.items()],
            body=body_text,
            content_type=response.headers.get("content-type"),
            resolved_url=str(response.url),
        )
    except httpx.TimeoutException:
        result["error"] = f"Request timed out after {int(timeout)}s."
        result["response_time_ms"] = int((time.perf_counter() - start) * 1000)
    except httpx.InvalidURL as exc:
        result["error"] = f"Invalid URL: {exc}"
    except httpx.ConnectError as exc:
        result["error"] = f"Could not connect to host. {exc}"
    except httpx.RequestError as exc:
        result["error"] = f"Network error ({exc.__class__.__name__}): {exc}"
    except Exception as exc:  # pragma: no cover - last-resort guard
        result["error"] = f"{exc.__class__.__name__}: {exc}"

    return result
