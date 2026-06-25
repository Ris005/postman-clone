"""Database engine, session factory and declarative base.

We use a single SQLite file living next to the application package. The
``check_same_thread`` flag is required because FastAPI may touch the same
connection from different threads when running sync endpoints in a threadpool.
"""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# <repo>/backend/postman_clone.db  (one level up from the app package)
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATABASE_PATH = os.environ.get(
    "DATABASE_PATH", os.path.join(BACKEND_DIR, "postman_clone.db")
)
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a request-scoped session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
