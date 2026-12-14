"""
One-time migration script to copy all data from local SQLite (`data/recruitment.db`)
into RDS PostgreSQL (`DATABASE_URL`).

Usage:
    cd backend
    set DATABASE_URL=postgresql://user:pass@rds-host:5432/dbname
    python scripts/migrate_sqlite_to_rds.py
"""
import os
from pathlib import Path
import sqlite3
import sys

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from config.settings import settings
from services.db_migrations import run_migrations
from services.db_service import DatabaseService


# Ordered by foreign-key dependencies (parents before children)
TABLES_IN_ORDER = [
    "jobs",
    "candidates",
    "screening_runs",
    "evaluations",
    "panelists",
    "interview_schedules",
    "email_invitations",
    "feedback_forms",
    "audit_logs",
    "oauth_tokens",
]


def migrate_sqlite_to_postgres(sqlite_path: Path, database_url: str) -> None:
    if not sqlite_path.exists():
        raise FileNotFoundError(f"SQLite database not found at: {sqlite_path}")
    if not database_url:
        raise ValueError("DATABASE_URL environment variable is required.")

    import psycopg

    print(f"Running PostgreSQL schema migrations on RDS...")
    applied = run_migrations(sqlite_path, database_url=database_url)
    print(f"Migrations applied: {applied}")
    # Ensure lazily-created tables (like panelists) exist
    DatabaseService(database_url=database_url).list_panelists()

    sq_conn = sqlite3.connect(str(sqlite_path))
    sq_conn.row_factory = sqlite3.Row

    with psycopg.connect(database_url) as pg_conn:
        for table in TABLES_IN_ORDER:
            exists = sq_conn.execute(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?;", (table,)
            ).fetchone()
            if not exists:
                continue

            rows = sq_conn.execute(f"SELECT * FROM {table};").fetchall()
            if not rows:
                print(f"  {table}: 0 rows (skipped)")
                continue

            cols = list(rows[0].keys())
            with pg_conn.cursor() as cur:
                for c in cols:
                    cur.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {c} TEXT;")
            pg_conn.commit()

            col_list = ", ".join(cols)
            placeholders = ", ".join(["%s"] * len(cols))
            sql = f"INSERT INTO {table} ({col_list}) VALUES ({placeholders}) ON CONFLICT DO NOTHING;"

            data = [tuple(row[c] for c in cols) for row in rows]
            with pg_conn.cursor() as cur:
                cur.executemany(sql, data)
            pg_conn.commit()
            print(f"  {table}: migrated {len(data)} rows")

    sq_conn.close()
    print("Done! All SQLite data has been migrated to RDS PostgreSQL.")


if __name__ == "__main__":
    db_url = os.getenv("DATABASE_URL", "") or settings.database_url
    migrate_sqlite_to_postgres(settings.sqlite_db_path, db_url)
