"""CRUD for saved requests."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/requests", tags=["requests"])


def _get_or_404(db: Session, request_id: int) -> models.SavedRequest:
    request = db.get(models.SavedRequest, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("", response_model=schemas.SavedRequestRead, status_code=201)
def create_request(payload: schemas.SavedRequestCreate, db: Session = Depends(get_db)):
    if db.get(models.Collection, payload.collection_id) is None:
        raise HTTPException(status_code=404, detail="Collection not found")
    # model_dump() flattens nested KeyValue models into plain dicts for the JSON columns.
    request = models.SavedRequest(**payload.model_dump())
    db.add(request)
    db.commit()
    db.refresh(request)
    return request


@router.get("/{request_id}", response_model=schemas.SavedRequestRead)
def get_request(request_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, request_id)


@router.patch("/{request_id}", response_model=schemas.SavedRequestRead)
def update_request(
    request_id: int,
    payload: schemas.SavedRequestUpdate,
    db: Session = Depends(get_db),
):
    request = _get_or_404(db, request_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(request, field, value)
    db.commit()
    db.refresh(request)
    return request


@router.delete("/{request_id}", status_code=204)
def delete_request(request_id: int, db: Session = Depends(get_db)):
    request = _get_or_404(db, request_id)
    db.delete(request)
    db.commit()
