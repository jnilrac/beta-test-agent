"""
Playwright runner tool — executes a named test suite against a target URL.
"""
import asyncio
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

TESTS_DIR = Path(__file__).parent.parent.parent / "tests"


async def run_playwright_test(
    device_ip: str,
    device_name: str,
    device_os: str,
    test_suite: str,
    target_url: str,
    headless: bool = True,
    username: str | None = None,
    password: str | None = None,
) -> dict[str, Any]:
    """Runs the specified Playwright test suite against a target URL on behalf of a device.

    Args:
        device_ip: Tailscale IP of the target device.
        device_name: Human-readable device name.
        device_os: Operating system of the target device (e.g. 'linux', 'iOS').
        test_suite: Name of the test suite to run (e.g. 'basic_smoke').
        target_url: The URL to test against.
        headless: Whether to run the browser headless (True) or headed (False).
        username: Optional test account username / email.
        password: Optional test account password.

    Returns a dict with: device_name, device_ip, status, duration_ms, output, error.
    """
    # iOS / Android cannot run Playwright remotely — flag for manual review
    if device_os.lower() in ("ios", "android"):
        return {
            "device_name": device_name,
            "device_ip": device_ip,
            "status": "manual_review_required",
            "duration_ms": 0,
            "output": f"Device OS '{device_os}' does not support automated browser testing. "
                      "Please manually verify on this device.",
            "error": None,
        }

    test_file = TESTS_DIR / f"{test_suite}.py"
    if not test_file.exists():
        return {
            "device_name": device_name,
            "device_ip": device_ip,
            "status": "error",
            "duration_ms": 0,
            "output": "",
            "error": f"Test suite '{test_suite}' not found at {test_file}",
        }

    start = time.monotonic()
    try:
        extra_env: dict[str, str] = {
            "BTA_TARGET_URL": target_url,
            "BTA_DEVICE_IP": device_ip,
            "BTA_DEVICE_NAME": device_name,
            "BTA_HEADLESS": "true" if headless else "false",
        }
        if username:
            extra_env["BTA_USERNAME"] = username
        if password:
            extra_env["BTA_PASSWORD"] = password

        proc = await asyncio.create_subprocess_exec(
            sys.executable,
            "-m",
            "pytest",
            str(test_file),
            "-v",
            "--tb=short",
            "--no-header",
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
            env={**os.environ, **extra_env},
        )
        stdout, _ = await asyncio.wait_for(proc.communicate(), timeout=120)
        duration_ms = int((time.monotonic() - start) * 1000)
        output = stdout.decode(errors="replace")
        status = "passed" if proc.returncode == 0 else "failed"
        return {
            "device_name": device_name,
            "device_ip": device_ip,
            "status": status,
            "duration_ms": duration_ms,
            "output": output,
            "error": None,
        }
    except asyncio.TimeoutError:
        duration_ms = int((time.monotonic() - start) * 1000)
        return {
            "device_name": device_name,
            "device_ip": device_ip,
            "status": "error",
            "duration_ms": duration_ms,
            "output": "",
            "error": "Test timed out after 120 seconds.",
        }
    except Exception as exc:
        duration_ms = int((time.monotonic() - start) * 1000)
        return {
            "device_name": device_name,
            "device_ip": device_ip,
            "status": "error",
            "duration_ms": duration_ms,
            "output": "",
            "error": str(exc),
        }
