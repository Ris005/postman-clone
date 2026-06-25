"""Seed sample data so the app is immediately usable.

Seeds two collections (pointing at the public JSONPlaceholder and httpbin test
APIs), two environments (one active), and a few history entries. Runs only when
the database has no collections yet, so it is safe to call on every startup.
"""

from . import models
from .database import SessionLocal


def kv(key: str, value: str, enabled: bool = True) -> dict:
    return {"key": key, "value": value, "enabled": enabled}


def _seed_jsonplaceholder() -> models.Collection:
    collection = models.Collection(
        name="JSONPlaceholder API",
        description="Free fake REST API for testing — uses the {{base_url}} variable.",
    )
    posts = models.Folder(name="Posts")
    collection.folders.append(posts)

    json_header = [kv("Content-Type", "application/json")]
    new_post = '{\n  "title": "frnd",\n  "body": "hello world",\n  "userId": 1\n}'

    posts.requests.extend(
        [
            models.SavedRequest(
                collection=collection, name="Get all posts",
                method="GET", url="{{base_url}}/posts", sort_order=0,
            ),
            models.SavedRequest(
                collection=collection, name="Get post by ID",
                method="GET", url="{{base_url}}/posts/1", sort_order=1,
            ),
            models.SavedRequest(
                collection=collection, name="Create post",
                method="POST", url="{{base_url}}/posts", sort_order=2,
                headers=json_header, body_mode="raw", body_raw=new_post,
                body_raw_language="json",
            ),
            models.SavedRequest(
                collection=collection, name="Update post",
                method="PUT", url="{{base_url}}/posts/1", sort_order=3,
                headers=json_header, body_mode="raw",
                body_raw='{\n  "title": "updated title"\n}', body_raw_language="json",
            ),
            models.SavedRequest(
                collection=collection, name="Delete post",
                method="DELETE", url="{{base_url}}/posts/1", sort_order=4,
            ),
        ]
    )
    collection.requests.append(
        models.SavedRequest(
            collection=collection, name="Get comments for a post",
            method="GET", url="{{base_url}}/comments", sort_order=5,
            params=[kv("postId", "1")],
        )
    )
    return collection


def _seed_httpbin() -> models.Collection:
    collection = models.Collection(
        name="HTTPBin",
        description="Request & response inspection service — great for auth/body demos.",
    )
    collection.requests.extend(
        [
            models.SavedRequest(
                collection=collection, name="GET with query params",
                method="GET", url="{{base_url}}/get", sort_order=0,
                params=[kv("foo", "bar"), kv("baz", "qux")],
            ),
            models.SavedRequest(
                collection=collection, name="POST raw JSON",
                method="POST", url="{{base_url}}/post", sort_order=1,
                headers=[kv("Content-Type", "application/json")],
                body_mode="raw", body_raw='{\n  "hello": "world"\n}',
                body_raw_language="json",
            ),
            models.SavedRequest(
                collection=collection, name="POST form-urlencoded",
                method="POST", url="{{base_url}}/post", sort_order=2,
                body_mode="x-www-form-urlencoded",
                body_urlencoded=[kv("field1", "value1"), kv("field2", "value2")],
            ),
            models.SavedRequest(
                collection=collection, name="Bearer token auth",
                method="GET", url="{{base_url}}/bearer", sort_order=3,
                auth_type="bearer", auth={"token": "{{token}}"},
            ),
            models.SavedRequest(
                collection=collection, name="Basic auth",
                method="GET", url="{{base_url}}/basic-auth/user/passwd", sort_order=4,
                auth_type="basic", auth={"username": "{{username}}", "password": "{{password}}"},
            ),
        ]
    )
    return collection


def _seed_environments() -> list[models.Environment]:
    jsonplaceholder = models.Environment(name="JSONPlaceholder", is_active=True)
    jsonplaceholder.variables = [
        models.Variable(key="base_url", value="https://jsonplaceholder.typicode.com"),
    ]
    httpbin = models.Environment(name="HTTPBin", is_active=False)
    httpbin.variables = [
        models.Variable(key="base_url", value="https://httpbin.org"),
        models.Variable(key="token", value="secret-token-123"),
        models.Variable(key="username", value="user"),
        models.Variable(key="password", value="passwd"),
    ]
    return [jsonplaceholder, httpbin]


def _seed_history() -> list[models.HistoryEntry]:
    return [
        models.HistoryEntry(
            name="Get all posts", method="GET",
            url="https://jsonplaceholder.typicode.com/posts",
            request={"method": "GET", "url": "{{base_url}}/posts"},
            success=True, status_code=200, status_text="OK",
            response_time_ms=212, response_size=27520,
            response={"headers": [kv("content-type", "application/json")], "body": "[…]",
                      "content_type": "application/json; charset=utf-8"},
        ),
        models.HistoryEntry(
            name="Get post by ID", method="GET",
            url="https://jsonplaceholder.typicode.com/posts/1",
            request={"method": "GET", "url": "{{base_url}}/posts/1"},
            success=True, status_code=200, status_text="OK",
            response_time_ms=98, response_size=292,
            response={"headers": [kv("content-type", "application/json")],
                      "body": '{\n  "userId": 1,\n  "id": 1\n}',
                      "content_type": "application/json; charset=utf-8"},
        ),
    ]


def seed_database() -> None:
    db = SessionLocal()
    try:
        if db.query(models.Collection).count() > 0:
            return  # already seeded
        db.add(_seed_jsonplaceholder())
        db.add(_seed_httpbin())
        for environment in _seed_environments():
            db.add(environment)
        for entry in _seed_history():
            db.add(entry)
        db.commit()
    finally:
        db.close()
