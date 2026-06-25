"""The runner endpoint: resolve variables, send the real request, log to history."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..runner import execute_request

router = APIRouter(prefix="/api", tags=["runner"])

# Bodies stored in history are capped; the live response keeps the (larger) full body.
HISTORY_BODY_CAP = 100_000


def _resolve_variable_map(db: Session, environment_id: int | None) -> dict[str, str]:
    """Build a flat {key: value} map from the chosen (or active) environment."""
    if environment_id is not None:
        environment = db.get(models.Environment, environment_id)
    else:
        environment = (
            db.query(models.Environment).filter_by(is_active=True).first()
        )
    if environment is None:
        return {}
    return {
        variable.key: variable.value
        for variable in environment.variables
        if variable.enabled and variable.key
    }


@router.post("/run", response_model=schemas.RunResponse)
def run_request(payload: schemas.RunRequest, db: Session = Depends(get_db)):
    variables = _resolve_variable_map(db, payload.environment_id)
    result = execute_request(payload, variables)

    if payload.save_to_history:
        body = result["body"]
        response_snapshot = None
        if result["success"]:
            response_snapshot = {
                "headers": result["headers"],
                "body": body[:HISTORY_BODY_CAP] if body else body,
                "content_type": result["content_type"],
            }
        entry = models.HistoryEntry(
            name=payload.name,
            method=payload.method.upper(),
            url=result["resolved_url"] or payload.url,
            request=payload.model_dump(exclude={"save_to_history"}),
            success=result["success"],
            status_code=result["status_code"],
            status_text=result["status_text"],
            error=result["error"],
            response_time_ms=result["response_time_ms"],
            response_size=result["response_size"],
            response=response_snapshot,
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        result["history_id"] = entry.id

    return result
