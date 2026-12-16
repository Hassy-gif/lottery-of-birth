"""Lottery of Birth API."""
import os
import re

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from observability import REQUEST_ID_HEADER, request_context, setup_logging
from simulator import DATA, SEED_PATTERN, TOTAL_BIRTHS, new_seed, simulate
from songs import song_for

COUNTRY_CODE = re.compile(r"^[A-Z]{2}$")
COUNTRY_BY_ISO2 = {c["iso2"]: c for c in DATA}

setup_logging()
app = FastAPI(title="Lottery of Birth API")

# Browsers only let our own frontend read responses from this API.
# (CORS is a browser rule: it doesn't stop curl or scripts from calling the API.)
origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
# Logs every request. Added before CORS so CORS wraps it: even our 500 error
# responses get CORS headers, so the browser can read the status and request ID.
app.middleware("http")(request_context)
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET"],
    allow_headers=[REQUEST_ID_HEADER],   # let the frontend send its request ID
    expose_headers=[REQUEST_ID_HEADER],  # let the frontend read it back
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/born")
def born():
    """Roll a brand-new life."""
    return simulate(new_seed())


@app.get("/api/life/{seed}")
def life(seed: str):
    """Replay a shared life from its ID."""
    if not SEED_PATTERN.fullmatch(seed):
        raise HTTPException(status_code=400, detail="Invalid life ID")
    return simulate(seed)


@app.get("/api/song/{iso2}")
def song(iso2: str):
    """A popular song from the country you were born in (a 30-second Deezer preview)."""
    if not COUNTRY_CODE.fullmatch(iso2) or iso2 not in COUNTRY_BY_ISO2:
        raise HTTPException(status_code=400, detail="Invalid country code")
    country = COUNTRY_BY_ISO2[iso2]
    track = song_for(iso2, country["name"], country["region"])
    if not track:
        raise HTTPException(status_code=503, detail="Music is unavailable right now")
    return track


@app.get("/api/stats")
def stats():
    return {
        "countries": len(DATA),
        "births_per_year": TOTAL_BIRTHS,
        "most_likely": [
            {"name": c["name"], "percent": round(c["births_per_year"] / TOTAL_BIRTHS * 100, 1)}
            for c in DATA[:10]
        ],
    }
