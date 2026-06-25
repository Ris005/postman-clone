"""Read/clear the request history (entries are written by the runner)."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[schemas.HistoryRead])
def list_history(
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    stmt = (
        select(models.HistoryEntry)
        .order_by(models.HistoryEntry.created_at.desc(), models.HistoryEntry.id.desc())
        .limit(limit)
    )
    return db.scalars(stmt).all()


@router.get("/{entry_id}", response_model=schemas.HistoryRead)
def get_history_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(models.HistoryEntry, entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="History entry not found")
    return entry


@router.delete("", status_code=204)
def clear_history(db: Session = Depends(get_db)):
    db.query(models.HistoryEntry).delete()
    db.commit()


@router.delete("/{entry_id}", status_code=204)
def delete_history_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(models.HistoryEntry, entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="History entry not found")
    db.delete(entry)
    db.commit()
