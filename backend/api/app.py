"""
FastAPI application entry point.
"""
import os
from pathlib import Path
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from db import init_db
from api.routes import devices, runs, stream

load_dotenv(Path(__file__).parent.parent / ".env")

CORS_ORIGIN = os.getenv("BTA_CORS_ORIGIN", "http://localhost:3000")
REPORTS_DIR = Path(__file__).parent.parent / "reports"
REPORTS_DIR.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="Beta Test Agent API",
    version="0.1.0",
    description="AI-driven Playwright testing across your Tailscale network.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[CORS_ORIGIN, "http://localhost:3000", "http://100.99.92.31:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(devices.router, prefix="/api", tags=["Devices"])
app.include_router(runs.router, prefix="/api", tags=["Runs"])
app.include_router(stream.router, prefix="/api", tags=["Stream"])

# Serve generated HTML reports as static files
app.mount("/reports", StaticFiles(directory=str(REPORTS_DIR), html=True), name="reports")


@app.get("/health")
def health():
    return {"status": "ok", "service": "beta-test-agent"}
