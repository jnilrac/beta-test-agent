"""
Database layer — SQLite via aiosqlite.
"""
import aiosqlite
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

DATABASE_PATH = os.getenv("BTA_DATABASE_PATH", "./beta_test_agent.db")

CREATE_RUNS_TABLE = """
CREATE TABLE IF NOT EXISTS runs (
    id          TEXT PRIMARY KEY,
    created_at  TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending',
    target_url  TEXT NOT NULL,
    test_suite  TEXT NOT NULL,
    devices     TEXT NOT NULL,
    headless    INTEGER NOT NULL DEFAULT 1,
    username    TEXT,
    report_url  TEXT,
    summary     TEXT,
    error       TEXT
);
"""

CREATE_LOGS_TABLE = """
CREATE TABLE IF NOT EXISTS run_logs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id      TEXT NOT NULL,
    ts          TEXT NOT NULL,
    level       TEXT NOT NULL DEFAULT 'info',
    message     TEXT NOT NULL,
    FOREIGN KEY (run_id) REFERENCES runs(id)
);
"""


async def get_db() -> aiosqlite.Connection:
    db = await aiosqlite.connect(DATABASE_PATH)
    db.row_factory = aiosqlite.Row
    return db


async def init_db():
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute(CREATE_RUNS_TABLE)
        await db.execute(CREATE_LOGS_TABLE)
        await db.execute(
            "CREATE INDEX IF NOT EXISTS idx_run_logs_run_id ON run_logs(run_id);"
        )
        await db.commit()
