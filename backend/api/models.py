"""
Pydantic models shared across the API.
"""
from __future__ import annotations
from typing import Literal, Optional
from pydantic import BaseModel, Field
from datetime import datetime


# ---------------------------------------------------------------------------
# Device models
# ---------------------------------------------------------------------------

class Device(BaseModel):
    name: str
    ip: str
    os: str
    status: Literal["online", "offline"]


# ---------------------------------------------------------------------------
# Run models
# ---------------------------------------------------------------------------

class RunRequest(BaseModel):
    target_url: str = Field(..., description="URL to test against (must be reachable on Tailscale)")
    test_suite: str = Field(default="basic_smoke", description="Test suite to run")
    devices: list[str] = Field(default=["all"], description="Device names to target, or ['all']")
    headless: bool = Field(default=True, description="Run browser headless (False = visible window)")
    username: Optional[str] = Field(default=None, description="Test account username / email")
    password: Optional[str] = Field(default=None, description="Test account password")


class RunLog(BaseModel):
    ts: str
    level: str
    message: str


class Run(BaseModel):
    id: str
    created_at: str
    status: Literal["pending", "running", "passed", "failed", "error"]
    target_url: str
    test_suite: str
    devices: str  # JSON-encoded list
    headless: Optional[int] = 1
    username: Optional[str] = None
    report_url: Optional[str] = None
    summary: Optional[str] = None
    error: Optional[str] = None


class RunDetail(Run):
    logs: list[RunLog] = []
