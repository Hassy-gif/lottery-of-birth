"""Request IDs, structured logs and timing for every API request.

Each request gets an ID. The frontend sends one in the X-Request-ID header
(or we create one), we log it with the result as one JSON line, and we send
it back so the frontend can show it in error messages. Search Render's logs
for that ID to find exactly what happened to one request.
"""
import json
import logging
import re
import sys
import time
import uuid
from datetime import datetime, timezone

from fastapi import Request
from fastapi.responses import JSONResponse

REQUEST_ID_HEADER = "X-Request-ID"
# Only accept simple IDs from clients, so nobody can inject junk into our logs.
VALID_REQUEST_ID = re.compile(r"[A-Za-z0-9-]{8,64}")

logger = logging.getLogger("lottery")


class JsonFormatter(logging.Formatter):
    """Writes each log record as one JSON object per line."""

    def format(self, record):
        entry = {
            "time": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
            "level": record.levelname,
            "message": record.getMessage(),
        }
        entry.update(getattr(record, "fields", {}))
        # When Datadog tracing is on (DD_LOGS_INJECTION=true), ddtrace adds the
        # current trace and span IDs to each record. Including them links every
        # log line to its trace in Datadog.
        for key in ("dd.trace_id", "dd.span_id", "dd.service", "dd.env", "dd.version"):
            value = getattr(record, key, None)
            if value not in (None, "", "0"):
                entry[key] = value
        if record.exc_info:
            entry["error"] = self.formatException(record.exc_info)
        return json.dumps(entry)


def setup_logging():
    handler = logging.StreamHandler(sys.stdout)  # Render collects stdout
    handler.setFormatter(JsonFormatter())
    logger.handlers = [handler]
    logger.setLevel(logging.INFO)
    logger.propagate = False


async def request_context(request: Request, call_next):
    """Middleware: attach a request ID, time the request, log the outcome."""
    incoming = request.headers.get(REQUEST_ID_HEADER, "")
    request_id = incoming if VALID_REQUEST_ID.fullmatch(incoming) else str(uuid.uuid4())
    request.state.request_id = request_id

    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        # Crash: still log it with the ID, and still return the ID to the browser.
        logger.exception("request crashed", extra={"fields": {
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "status": 500,
            "duration_ms": round((time.perf_counter() - start) * 1000, 1),
        }})
        response = JSONResponse({"detail": "Internal server error"}, status_code=500)
        response.headers[REQUEST_ID_HEADER] = request_id
        return response

    duration_ms = round((time.perf_counter() - start) * 1000, 1)
    level = logging.WARNING if response.status_code >= 400 else logging.INFO
    # No IP addresses or personal data in logs: just what we need to debug.
    logger.log(level, "request finished", extra={"fields": {
        "request_id": request_id,
        "method": request.method,
        "path": request.url.path,
        "status": response.status_code,
        "duration_ms": duration_ms,
    }})
    response.headers[REQUEST_ID_HEADER] = request_id
    return response
