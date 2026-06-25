"""SQLAlchemy ORM models.

Schema overview
---------------
Collection 1───* Folder        (folders can self-nest via ``parent_id``)
Collection 1───* SavedRequest   (a request may optionally live inside a Folder)
Environment 1──* Variable
HistoryEntry                    (flat log, snapshots the request + response)

Relational structure is used for ownership/lifecycle (cascading deletes), while
the genuinely variadic parts of an HTTP request — query params, headers, body
fields, auth config and the response snapshot — are stored as JSON columns. This
keeps the schema small and avoids a brittle key/value table per request part.
"""

from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.types import JSON

from .database import Base


class Collection(Base):
    __tablename__ = "collections"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    folders = relationship(
        "Folder",
        back_populates="collection",
        cascade="all, delete-orphan",
        order_by="Folder.name",
    )
    requests = relationship(
        "SavedRequest",
        back_populates="collection",
        cascade="all, delete-orphan",
        order_by="SavedRequest.sort_order",
    )


class Folder(Base):
    """A folder inside a collection. ``parent_id`` allows arbitrary nesting."""

    __tablename__ = "folders"

    id = Column(Integer, primary_key=True, index=True)
    collection_id = Column(
        Integer, ForeignKey("collections.id", ondelete="CASCADE"), nullable=False
    )
    parent_id = Column(
        Integer, ForeignKey("folders.id", ondelete="CASCADE"), nullable=True
    )
    name = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    collection = relationship("Collection", back_populates="folders")
    requests = relationship(
        "SavedRequest",
        back_populates="folder",
        cascade="all, delete-orphan",
    )


class SavedRequest(Base):
    """A persisted HTTP request belonging to a collection (optionally a folder)."""

    __tablename__ = "requests"

    id = Column(Integer, primary_key=True, index=True)
    collection_id = Column(
        Integer, ForeignKey("collections.id", ondelete="CASCADE"), nullable=False
    )
    folder_id = Column(
        Integer, ForeignKey("folders.id", ondelete="CASCADE"), nullable=True
    )
    name = Column(String(255), nullable=False, default="Untitled Request")
    method = Column(String(10), nullable=False, default="GET")
    url = Column(Text, nullable=False, default="")

    # [{ "key": str, "value": str, "enabled": bool }]
    params = Column(JSON, nullable=False, default=list)
    headers = Column(JSON, nullable=False, default=list)

    # "none" | "bearer" | "basic"
    auth_type = Column(String(20), nullable=False, default="none")
    auth = Column(JSON, nullable=False, default=dict)

    # "none" | "raw" | "form-data" | "x-www-form-urlencoded"
    body_mode = Column(String(30), nullable=False, default="none")
    body_raw = Column(Text, nullable=True, default="")
    body_raw_language = Column(String(10), nullable=False, default="json")
    body_form_data = Column(JSON, nullable=False, default=list)
    body_urlencoded = Column(JSON, nullable=False, default=list)

    sort_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    collection = relationship("Collection", back_populates="requests")
    folder = relationship("Folder", back_populates="requests")


class Environment(Base):
    __tablename__ = "environments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    # At most one environment is "active" at a time (enforced in the service layer).
    is_active = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    variables = relationship(
        "Variable",
        back_populates="environment",
        cascade="all, delete-orphan",
        order_by="Variable.id",
    )


class Variable(Base):
    __tablename__ = "variables"

    id = Column(Integer, primary_key=True, index=True)
    environment_id = Column(
        Integer, ForeignKey("environments.id", ondelete="CASCADE"), nullable=False
    )
    key = Column(String(255), nullable=False)
    value = Column(Text, nullable=False, default="")
    enabled = Column(Boolean, nullable=False, default=True)

    environment = relationship("Environment", back_populates="variables")


class HistoryEntry(Base):
    """A flat, append-only log of every request actually sent through the runner."""

    __tablename__ = "history"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=True)
    method = Column(String(10), nullable=False)
    url = Column(Text, nullable=False)

    # Full snapshot of the request the user sent (so it can repopulate the builder).
    request = Column(JSON, nullable=False, default=dict)

    success = Column(Boolean, nullable=False, default=False)
    status_code = Column(Integer, nullable=True)
    status_text = Column(String(255), nullable=True)
    error = Column(Text, nullable=True)
    response_time_ms = Column(Integer, nullable=True)
    response_size = Column(Integer, nullable=True)

    # { "headers": [...], "body": str, "content_type": str } (body may be truncated)
    response = Column(JSON, nullable=True)

    created_at = Column(DateTime, server_default=func.now(), index=True)
