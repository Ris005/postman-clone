"""CRUD for environments and their variables.

At most one environment is active at a time; activating one deactivates the rest.
Updating ``variables`` replaces the whole set (orphaned rows are cascade-deleted).
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/environments", tags=["environments"])


def _get_or_404(db: Session, environment_id: int) -> models.Environment:
    environment = db.get(models.Environment, environment_id)
    if environment is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    return environment


def _deactivate_others(db: Session, keep_id: int) -> None:
    db.query(models.Environment).filter(models.Environment.id != keep_id).update(
        {models.Environment.is_active: False}
    )


@router.get("", response_model=list[schemas.EnvironmentRead])
def list_environments(db: Session = Depends(get_db)):
    stmt = (
        select(models.Environment)
        .options(selectinload(models.Environment.variables))
        .order_by(models.Environment.id)
    )
    return db.scalars(stmt).all()


@router.post("", response_model=schemas.EnvironmentRead, status_code=201)
def create_environment(
    payload: schemas.EnvironmentCreate, db: Session = Depends(get_db)
):
    environment = models.Environment(name=payload.name, is_active=False)
    environment.variables = [
        models.Variable(key=v.key, value=v.value, enabled=v.enabled)
        for v in payload.variables
    ]
    db.add(environment)
    db.commit()
    db.refresh(environment)
    return environment


@router.get("/{environment_id}", response_model=schemas.EnvironmentRead)
def get_environment(environment_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, environment_id)


@router.patch("/{environment_id}", response_model=schemas.EnvironmentRead)
def update_environment(
    environment_id: int,
    payload: schemas.EnvironmentUpdate,
    db: Session = Depends(get_db),
):
    environment = _get_or_404(db, environment_id)
    data = payload.model_dump(exclude_unset=True)

    if "name" in data:
        environment.name = data["name"]

    if "is_active" in data:
        environment.is_active = bool(data["is_active"])
        if environment.is_active:
            _deactivate_others(db, environment.id)

    if data.get("variables") is not None:
        # Replace the full set; delete-orphan cascade removes the old rows.
        environment.variables = [
            models.Variable(key=v.key, value=v.value, enabled=v.enabled)
            for v in payload.variables
        ]

    db.commit()
    db.refresh(environment)
    return environment


@router.delete("/{environment_id}", status_code=204)
def delete_environment(environment_id: int, db: Session = Depends(get_db)):
    environment = _get_or_404(db, environment_id)
    db.delete(environment)
    db.commit()
