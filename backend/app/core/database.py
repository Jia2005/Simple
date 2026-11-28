import json
import sqlite3
from typing import Any, Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from app.core.config import DATABASE_PATH, DATABASE_URL
from app.models import Base

is_sqlite = DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_connection() -> sqlite3.Connection:
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    if is_sqlite:
        DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    # Create SQLAlchemy ORM tables
    Base.metadata.create_all(bind=engine)
    # Preserve legacy demo SQLite tables for backwards compatibility
    with get_connection() as conn:
        conn.executescript(
            '''
            CREATE TABLE IF NOT EXISTS loan_applications (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                payload TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS insurance_applications (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                payload TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS transactions (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                payload TEXT NOT NULL
            );
            '''
        )
    from app.services.seed import seed_demo_data
    with SessionLocal() as db:
        seed_demo_data(db)


def insert_record(table: str, record_id: str, created_at: str, payload: dict[str, Any]) -> None:
    allowed = {"loan_applications", "insurance_applications", "transactions"}
    if table not in allowed:
        raise ValueError("Unsupported table")
    with get_connection() as conn:
        conn.execute(
            f"INSERT INTO {table} (id, created_at, payload) VALUES (?, ?, ?)",
            (record_id, created_at, json.dumps(payload)),
        )


def list_records(table: str) -> list[dict[str, Any]]:
    allowed = {"loan_applications", "insurance_applications", "transactions"}
    if table not in allowed:
        raise ValueError("Unsupported table")
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT payload FROM {table} ORDER BY created_at DESC"
        ).fetchall()
    return [json.loads(row["payload"]) for row in rows]
