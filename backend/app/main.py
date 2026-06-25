"""FastAPI application entrypoint.

Creates the schema, seeds sample data on first run, enables permissive CORS for
the Next.js dev server, and mounts the CRUD + runner routers.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import (
    collections,
    environments,
    folders,
    history,
    requests,
    run,
)
from .seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create the schema and seed sample data once, on boot.
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield


app = FastAPI(
    title="API Client Platform",
    description="Backend proxy/runner and persistence for a Postman-style API client.",
    version="1.0.0",
    lifespan=lifespan,
)

# The frontend runs on a different origin; the browser would otherwise block it.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["meta"])
def root() -> dict:
    return {"status": "ok", "service": "api-client-platform", "docs": "/docs"}


@app.get("/api/health", tags=["meta"])
def health() -> dict:
    return {"status": "ok"}


for module in (collections, folders, requests, environments, history, run):
    app.include_router(module.router)
