"""API + runner tests. Run from the backend dir with: pytest

Uses an isolated temp SQLite file (DATABASE_PATH is set before the app imports),
so tests never touch the dev database.
"""

import os
import tempfile

os.environ["DATABASE_PATH"] = os.path.join(tempfile.gettempdir(), "test_postman_clone.db")
if os.path.exists(os.environ["DATABASE_PATH"]):
    os.remove(os.environ["DATABASE_PATH"])

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.runner import resolve_variables


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:  # fires lifespan -> create tables + seed
        yield c


# ----- runner unit ------------------------------------------------------------ #
def test_variable_resolution():
    assert resolve_variables("{{base_url}}/x", {"base_url": "https://h"}) == "https://h/x"
    assert resolve_variables("{{a}}-{{b}}", {"a": "1", "b": "2"}) == "1-2"
    # unknown variables are left untouched
    assert resolve_variables("{{missing}}/x", {}) == "{{missing}}/x"


# ----- seed ------------------------------------------------------------------- #
def test_seed_data(client):
    cols = client.get("/api/collections").json()
    assert len(cols) >= 2
    assert "JSONPlaceholder API" in {c["name"] for c in cols}

    envs = client.get("/api/environments").json()
    assert any(e["is_active"] for e in envs)


# ----- collections / requests CRUD ------------------------------------------- #
def test_collection_crud(client):
    created = client.post("/api/collections", json={"name": "Test"}).json()
    cid = created["id"]
    assert created["name"] == "Test"

    renamed = client.patch(f"/api/collections/{cid}", json={"name": "Renamed"}).json()
    assert renamed["name"] == "Renamed"

    assert client.delete(f"/api/collections/{cid}").status_code == 204
    assert client.get(f"/api/collections/{cid}").status_code == 404


def test_request_crud_roundtrips_json_fields(client):
    cid = client.post("/api/collections", json={"name": "C"}).json()["id"]
    payload = {
        "collection_id": cid,
        "name": "R",
        "method": "POST",
        "url": "{{base_url}}/x",
        "headers": [{"key": "A", "value": "B", "enabled": True}],
        "body_mode": "raw",
        "body_raw": '{"k": 1}',
    }
    created = client.post("/api/requests", json=payload).json()
    assert created["method"] == "POST"
    assert created["headers"][0]["key"] == "A"
    assert created["body_raw"] == '{"k": 1}'

    updated = client.patch(f"/api/requests/{created['id']}", json={"name": "R2"}).json()
    assert updated["name"] == "R2"
    assert client.delete(f"/api/requests/{created['id']}").status_code == 204


def test_create_request_in_missing_collection_404(client):
    res = client.post("/api/requests", json={"collection_id": 999999, "name": "x"})
    assert res.status_code == 404


# ----- environments ----------------------------------------------------------- #
def test_environment_activation_is_exclusive(client):
    e1 = client.post("/api/environments", json={"name": "E1", "variables": [{"key": "k", "value": "v"}]}).json()
    e2 = client.post("/api/environments", json={"name": "E2", "variables": []}).json()
    client.patch(f"/api/environments/{e1['id']}", json={"is_active": True})
    client.patch(f"/api/environments/{e2['id']}", json={"is_active": True})

    actives = [e for e in client.get("/api/environments").json() if e["is_active"]]
    assert len(actives) == 1
    assert actives[0]["id"] == e2["id"]


def test_environment_variable_replacement(client):
    env = client.post("/api/environments", json={"name": "E", "variables": [{"key": "a", "value": "1"}]}).json()
    updated = client.patch(
        f"/api/environments/{env['id']}",
        json={"variables": [{"key": "b", "value": "2", "enabled": True}]},
    ).json()
    keys = {v["key"] for v in updated["variables"]}
    assert keys == {"b"}


# ----- runner + history ------------------------------------------------------- #
def test_run_empty_url_is_graceful(client):
    res = client.post("/api/run", json={"method": "GET", "url": "", "save_to_history": False}).json()
    assert res["success"] is False
    assert "URL" in (res["error"] or "")


def test_run_connection_error_is_graceful_and_logged(client):
    before = len(client.get("/api/history").json())
    # Discard port → connection refused, exercised without external network.
    res = client.post("/api/run", json={"method": "GET", "url": "http://127.0.0.1:9/nope"}).json()
    assert res["success"] is False
    assert res["error"]
    after = len(client.get("/api/history").json())
    assert after == before + 1
