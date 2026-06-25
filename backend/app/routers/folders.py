"""CRUD for folders nested inside a collection."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/folders", tags=["folders"])


def _get_or_404(db: Session, folder_id: int) -> models.Folder:
    folder = db.get(models.Folder, folder_id)
    if folder is None:
        raise HTTPException(status_code=404, detail="Folder not found")
    return folder


@router.post("", response_model=schemas.FolderRead, status_code=201)
def create_folder(payload: schemas.FolderCreate, db: Session = Depends(get_db)):
    if db.get(models.Collection, payload.collection_id) is None:
        raise HTTPException(status_code=404, detail="Collection not found")
    folder = models.Folder(
        collection_id=payload.collection_id,
        name=payload.name,
        parent_id=payload.parent_id,
    )
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


@router.patch("/{folder_id}", response_model=schemas.FolderRead)
def update_folder(
    folder_id: int, payload: schemas.FolderUpdate, db: Session = Depends(get_db)
):
    folder = _get_or_404(db, folder_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(folder, field, value)
    db.commit()
    db.refresh(folder)
    return folder


@router.delete("/{folder_id}", status_code=204)
def delete_folder(folder_id: int, db: Session = Depends(get_db)):
    folder = _get_or_404(db, folder_id)
    db.delete(folder)
    db.commit()
