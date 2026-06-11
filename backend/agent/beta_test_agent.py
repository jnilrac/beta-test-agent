"""
Beta Test Agent — Google Antigravity SDK agent definition.

This module defines the AGY agent that orchestrates Playwright test runs
across all Tailscale-connected devices.
"""
from __future__ import annotations

import asyncio
import json
import os
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from google.antigravity import Agent, LocalAgentConfig

from agent.tools.tailscale import get_tailscale_devices
from agent.tools.playwright_runner import run_playwright_test
from agent.tools.report import aggregate_results

load_dotenv(Path(__file__).parent.parent / ".env")

SYSTEM_INSTRUCTIONS = """
You are Beta Test Agent — an autonomous testing coordinator for a Tailscale network.

Your job when given a test run request:
1. Call get_tailscale_devices() to discover all peers on the Tailscale network.
2. Filter to only the devices the user requested (or all online devices if 'all' was specified).
3. For each device, call run_playwright_test() with the provided test_suite and target_url.
   - iOS and Android devices will be automatically flagged as 'manual_review_required'.
   - Run tests concurrently across devices for speed.
4. Call aggregate_results() with all per-device results.
5. Return a clear, structured summary: overall status, per-device breakdown, and any failures or errors.

Always be concise and factual. Do not make up test results. If a tool call fails, report the error clearly.
"""


def _make_config() -> LocalAgentConfig:
    api_key = os.getenv("GEMINI_API_KEY")
    return LocalAgentConfig(
        api_key=api_key,
        system_instructions=SYSTEM_INSTRUCTIONS,
        tools=[
            get_tailscale_devices,
            run_playwright_test,
            aggregate_results,
        ],
    )


async def run_agent_stream(
    target_url: str,
    test_suite: str,
    devices: list[str],
    run_id: str,
    headless: bool = True,
    username: str | None = None,
    password: str | None = None,
) -> AsyncIterator[str]:
    """
    Run the beta test agent and yield log lines as they arrive.
    """
    cred_info = ""
    if username:
        cred_info = f"\nTest credentials — Username: {username}, Password: [provided]"

    prompt = (
        f"Run beta tests.\n"
        f"Run ID: {run_id}\n"
        f"Target URL: {target_url}\n"
        f"Test suite: {test_suite}\n"
        f"Devices: {json.dumps(devices)}\n"
        f"Headless mode: {headless}{cred_info}\n\n"
        f"Discover devices, run the tests (pass the run_id to run_playwright_test), "
        f"aggregate results, and return a structured summary."
    )

    config = _make_config()
    async with Agent(config) as agent:
        response = await agent.chat(prompt)
        async for chunk in response:
            yield chunk
