"""Pydantic request/response schemas (the API contract).

``RequestSpec`` captures the full definition of an HTTP request and is shared by
both the persisted-request payloads and the live "run" payload, so the builder
on the frontend can use one shape everywhere.
"""

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


# --------------------------------------------------------------------------- #
# Shared building blocks
# --------------------------------------------------------------------------- #
class KeyValue(BaseModel):
    key: str = ""
    value: str = ""
    enabled: bool = True


class RequestSpec(BaseModel):
    """Everything needed to describe (and replay) an HTTP request."""

    method: str = "GET"
    url: str = ""
    params: list[KeyValue] = Field(default_factory=list)
    headers: list[KeyValue] = Field(default_factory=list)

    auth_type: str = "none"  # none | bearer | basic
    auth: dict[str, Any] = Field(default_factory=dict)

    body_mode: str = "none"  # none | raw | form-data | x-www-form-urlencoded
    body_raw: str = ""
    body_raw_language: str = "json"  # json | text | xml | html
    body_form_data: list[KeyValue] = Field(default_factory=list)
    body_urlencoded: list[KeyValue] = Field(default_factory=list)


# --------------------------------------------------------------------------- #
# Collections
# --------------------------------------------------------------------------- #
class CollectionCreate(BaseModel):
    name: str
    description: Optional[str] = None


class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class CollectionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


# --------------------------------------------------------------------------- #
# Folders
# --------------------------------------------------------------------------- #
class FolderCreate(BaseModel):
    collection_id: int
    name: str
    parent_id: Optional[int] = None


class FolderUpdate(BaseModel):
    name: Optional[str] = None
    parent_id: Optional[int] = None


class FolderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    collection_id: int
    parent_id: Optional[int] = None
    name: str
    created_at: datetime


# --------------------------------------------------------------------------- #
# Saved requests
# --------------------------------------------------------------------------- #
class SavedRequestCreate(RequestSpec):
    collection_id: int
    folder_id: Optional[int] = None
    name: str = "Untitled Request"
    sort_order: int = 0


class SavedRequestUpdate(BaseModel):
    name: Optional[str] = None
    folder_id: Optional[int] = None
    method: Optional[str] = None
    url: Optional[str] = None
    params: Optional[list[KeyValue]] = None
    headers: Optional[list[KeyValue]] = None
    auth_type: Optional[str] = None
    auth: Optional[dict[str, Any]] = None
    body_mode: Optional[str] = None
    body_raw: Optional[str] = None
    body_raw_language: Optional[str] = None
    body_form_data: Optional[list[KeyValue]] = None
    body_urlencoded: Optional[list[KeyValue]] = None
    sort_order: Optional[int] = None


class SavedRequestRead(RequestSpec):
    model_config = ConfigDict(from_attributes=True)

    id: int
    collection_id: int
    folder_id: Optional[int] = None
    name: str
    sort_order: int
    created_at: datetime
    updated_at: Optional[datetime] = None


class CollectionDetail(CollectionRead):
    """A collection together with its folders and requests (for the sidebar tree)."""

    folders: list[FolderRead] = Field(default_factory=list)
    requests: list[SavedRequestRead] = Field(default_factory=list)


# --------------------------------------------------------------------------- #
# Environments & variables
# --------------------------------------------------------------------------- #
class VariableBase(BaseModel):
    key: str
    value: str = ""
    enabled: bool = True


class VariableRead(VariableBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


class EnvironmentCreate(BaseModel):
    name: str
    variables: list[VariableBase] = Field(default_factory=list)


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = None
    is_active: Optional[bool] = None
    # When provided, the variable list is fully replaced.
    variables: Optional[list[VariableBase]] = None


class EnvironmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    is_active: bool
    variables: list[VariableRead] = Field(default_factory=list)
    created_at: datetime
    updated_at: Optional[datetime] = None


# --------------------------------------------------------------------------- #
# History
# --------------------------------------------------------------------------- #
class HistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: Optional[str] = None
    method: str
    url: str
    request: dict[str, Any]
    success: bool
    status_code: Optional[int] = None
    status_text: Optional[str] = None
    error: Optional[str] = None
    response_time_ms: Optional[int] = None
    response_size: Optional[int] = None
    response: Optional[dict[str, Any]] = None
    created_at: datetime


# --------------------------------------------------------------------------- #
# Runner (send a real request through the backend proxy)
# --------------------------------------------------------------------------- #
class RunRequest(RequestSpec):
    # If omitted, the currently active environment (if any) is used.
    environment_id: Optional[int] = None
    name: Optional[str] = None
    save_to_history: bool = True


class ResponseHeader(BaseModel):
    key: str
    value: str


class RunResponse(BaseModel):
    success: bool
    status_code: Optional[int] = None
    status_text: Optional[str] = None
    response_time_ms: Optional[int] = None
    response_size: Optional[int] = None
    headers: list[ResponseHeader] = Field(default_factory=list)
    body: Optional[str] = None
    content_type: Optional[str] = None
    resolved_url: Optional[str] = None
    error: Optional[str] = None
    history_id: Optional[int] = None
