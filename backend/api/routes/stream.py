"""
/api/runs/{run_id}/stream — SSE log stream for a live run.
"""
import asyncio
from fastapi import APIRouter, Request
from sse_starlette.sse import EventSourceResponse

from db import get_db, DATABASE_PATH
import aiosqlite

router = APIRouter()


async def _log_generator(run_id: str, request: Request):
    """Yields log messages as SSE events, tailing the DB until the run finishes."""
    last_id = 0
    while True:
        if await request.is_disconnected():
            break

        async with aiosqlite.connect(DATABASE_PATH) as db:
            db.row_factory = aiosqlite.Row
            # Fetch new log lines
            async with db.execute(
                "SELECT id, message FROM run_logs WHERE run_id = ? AND id > ? ORDER BY id",
                (run_id, last_id),
            ) as cur:
                rows = await cur.fetchall()
                for row in rows:
                    last_id = row["id"]
                    yield {"data": row["message"]}

            # Check if run is done
            async with db.execute(
                "SELECT status FROM runs WHERE id = ?", (run_id,)
            ) as cur:
                row = await cur.fetchone()
                if row and row["status"] not in ("pending", "running"):
                    yield {"data": f"[RUN COMPLETE: {row['status']}]", "event": "done"}
                    return

        await asyncio.sleep(0.5)


@router.get("/runs/{run_id}/stream")
async def stream_run_logs(run_id: str, request: Request):
    """SSE endpoint — streams live log output for a running test."""
    return EventSourceResponse(_log_generator(run_id, request))
