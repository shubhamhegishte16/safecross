"""SQLite database initialization and parameterized query helpers."""

import sqlite3
from contextlib import contextmanager
from typing import Generator

from app.config import DB_PATH


def get_connection() -> sqlite3.Connection:
    """Create a SQLite connection with foreign keys enabled."""
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session() -> Generator[sqlite3.Connection, None, None]:
    """Provide a transactional SQLite session context manager."""
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except sqlite3.Error:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Initialize required SQLite tables if they do not exist."""
    with db_session() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                original_filename TEXT NOT NULL,
                upload_timestamp TEXT NOT NULL,
                processing_status TEXT NOT NULL,
                total_frames_processed INTEGER NOT NULL DEFAULT 0,
                total_people INTEGER NOT NULL DEFAULT 0,
                total_motorcycles INTEGER NOT NULL DEFAULT 0,
                total_bicycles INTEGER NOT NULL DEFAULT 0,
                total_cars INTEGER NOT NULL DEFAULT 0,
                total_vehicles INTEGER NOT NULL DEFAULT 0,
                total_risk_events INTEGER NOT NULL DEFAULT 0,
                annotated_video_path TEXT
            );
            """
        )
        # Safe migration for existing databases created before annotated_video_path
        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(analyses);").fetchall()
        }
        if "annotated_video_path" not in cols:
            conn.execute("ALTER TABLE analyses ADD COLUMN annotated_video_path TEXT;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS risk_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                analysis_id INTEGER NOT NULL,
                timestamp TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                involved_objects TEXT NOT NULL,
                risk_description TEXT NOT NULL,
                confidence REAL NOT NULL,
                evidence_path TEXT,
                FOREIGN KEY (analysis_id) REFERENCES analyses(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_risk_events_analysis_id ON risk_events(analysis_id);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_risk_events_level ON risk_events(risk_level);"
        )
