"""
Basic smoke test suite — runs against BTA_TARGET_URL.

This test suite checks:
1. The page loads (HTTP 200)
2. The page has a non-empty <title>
3. No JavaScript console errors on load
"""
import os
import pytest
from playwright.sync_api import Page, expect


TARGET_URL = os.getenv("BTA_TARGET_URL", "http://localhost:3000")


def test_page_loads(page: Page):
    """Page should return HTTP 200 and load without a network error."""
    response = page.goto(TARGET_URL, wait_until="domcontentloaded", timeout=30_000)
    assert response is not None, "No response received"
    assert response.ok, f"Expected 2xx, got {response.status}"


def test_page_has_title(page: Page):
    """Page <title> should be non-empty."""
    page.goto(TARGET_URL, wait_until="domcontentloaded", timeout=30_000)
    title = page.title()
    assert title.strip(), "Page title is empty"
    print(f"Page title: {title}")


def test_no_console_errors(page: Page):
    """No console errors should appear on initial load."""
    errors: list[str] = []
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(TARGET_URL, wait_until="networkidle", timeout=30_000)
    assert not errors, f"Console errors found: {errors}"
