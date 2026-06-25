"""CRUD for collections (and the nested tree used by the sidebar)."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/collections", tags=["collections"])


def _get_or_404(db: Session, collection_id: int) -> models.Collection:
    collection = db.get(models.Collection, collection_id)
    if collection is None:
        raise HTTPException(status_code=404, detail="Collection not found")
    return collection


@router.get("", response_model=list[schemas.CollectionDetail])
def list_collections(db: Session = Depends(get_db)):
    """Return every collection with its folders and requests eagerly loaded."""
    stmt = (
        select(models.Collection)
        .options(
            selectinload(models.Collection.folders),
            selectinload(models.Collection.requests),
        )
        .order_by(models.Collection.id)
    )
    return db.scalars(stmt).all()


@router.post("", response_model=schemas.CollectionDetail, status_code=201)
def create_collection(payload: schemas.CollectionCreate, db: Session = Depends(get_db)):
    collection = models.Collection(name=payload.name, description=payload.description)
    db.add(collection)
    db.commit()
    db.refresh(collection)
    return collection


@router.get("/{collection_id}", response_model=schemas.CollectionDetail)
def get_collection(collection_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, collection_id)


@router.patch("/{collection_id}", response_model=schemas.CollectionDetail)
def update_collection(
    collection_id: int,
    payload: schemas.CollectionUpdate,
    db: Session = Depends(get_db),
):
    collection = _get_or_404(db, collection_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(collection, field, value)
    db.commit()
    db.refresh(collection)
    return collection


@router.delete("/{collection_id}", status_code=204)
def delete_collection(collection_id: int, db: Session = Depends(get_db)):
    collection = _get_or_404(db, collection_id)
    db.delete(collection)
    db.commit()
