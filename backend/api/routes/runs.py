"""
/api/runs — create and list test runs.
"""
from __future__ import annotations

import asyncio
import json
import uuid
from datetime import datetime, timezone

import aiosqlite
from fastapi import APIRouter, BackgroundTasks, HTTPException

from api.models import Run, RunDetail, RunLog, RunRequest
from db import get_db, DATABASE_PATH
from agent.beta_test_agent import run_agent_stream
from pathlib import Path
import aiosqlite

REPORTS_DIR = Path(__file__).parent.parent.parent / "reports"

router = APIRouter()


# ---------------------------------------------------------------------------
# Background worker — runs the AGY agent and persists logs
# ---------------------------------------------------------------------------

async def _execute_run(run_id: str, request: RunRequest):
    """Background task: streams the AGY agent and writes logs to DB."""
    db = await get_db()
    try:
        await db.execute(
            "UPDATE runs SET status = 'running' WHERE id = ?", (run_id,)
        )
        await db.commit()

        chunks: list[str] = []
        now = lambda: datetime.now(timezone.utc).isoformat()

        async for chunk in run_agent_stream(
            target_url=request.target_url,
            test_suite=request.test_suite,
            devices=request.devices,
            run_id=run_id,
            headless=request.headless,
            username=request.username,
            password=request.password,
        ):
            chunks.append(chunk)
            await db.execute(
                "INSERT INTO run_logs (run_id, ts, level, message) VALUES (?, ?, ?, ?)",
                (run_id, now(), "info", chunk),
            )
            await db.commit()

        summary = "".join(chunks)
        # Determine overall status from summary keywords
        status = "passed"
        summary_lower = summary.lower()
        if any(k in summary_lower for k in ("failed", "error", "exception")):
            status = "failed"

        # Scan for generated HTML reports — pick the first device report as the
        # top-level report_url; all per-device reports are accessible under /reports/{run_id}/
        report_url: str | None = None
        run_report_dir = REPORTS_DIR / run_id
        if run_report_dir.exists():
            device_dirs = sorted(run_report_dir.iterdir())
            for d in device_dirs:
                candidate = d / "index.html"
                if candidate.exists():
                    report_url = f"/reports/{run_id}/{d.name}/index.html"
                    break

        await db.execute(
            "UPDATE runs SET status = ?, summary = ?, report_url = ? WHERE id = ?",
            (status, summary, report_url, run_id),
        )
        await db.commit()

    except Exception as exc:
        await db.execute(
            "UPDATE runs SET status = 'error', error = ? WHERE id = ?",
            (str(exc), run_id),
        )
        await db.commit()
    finally:
        await db.close()


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.post("/runs", status_code=201)
async def create_run(request: RunRequest, background_tasks: BackgroundTasks):
    """Create a new test run and start it in the background."""
    run_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    db = await get_db()
    try:
        await db.execute(
            """
            INSERT INTO runs (id, created_at, status, target_url, test_suite, devices, headless, username)
            VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)
            """,
            (
                run_id, created_at,
                request.target_url, request.test_suite,
                json.dumps(request.devices),
                1 if request.headless else 0,
                request.username,
            ),
        )
        await db.commit()
    finally:
        await db.close()

    background_tasks.add_task(_execute_run, run_id, request)
    return {"run_id": run_id, "status": "pending"}


@router.get("/runs", response_model=list[Run])
async def list_runs():
    """List all test runs, most recent first."""
    db = await get_db()
    try:
        async with db.execute(
            "SELECT * FROM runs ORDER BY created_at DESC LIMIT 100"
        ) as cursor:
            rows = await cursor.fetchall()
            return [dict(r) for r in rows]
    finally:
        await db.close()


@router.get("/runs/{run_id}", response_model=RunDetail)
async def get_run(run_id: str):
    """Get a single run with its full log."""
    db = await get_db()
    try:
        async with db.execute("SELECT * FROM runs WHERE id = ?", (run_id,)) as cur:
            row = await cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Run not found")

        async with db.execute(
            "SELECT ts, level, message FROM run_logs WHERE run_id = ? ORDER BY id",
            (run_id,),
        ) as cur:
            logs = [dict(r) for r in await cur.fetchall()]

        result = dict(row)
        result["logs"] = logs
        return result
    finally:
        await db.close()
