"""
pytest conftest for Playwright tests.
Reads BTA_HEADLESS env var (default: true).
Reads BTA_USERNAME / BTA_PASSWORD for test suites that need auth.
"""
import os
import pytest
from playwright.sync_api import sync_playwright

# headed=True when BTA_HEADLESS=false, otherwise default headless
_HEADLESS = os.getenv("BTA_HEADLESS", "true").lower() != "false"


@pytest.fixture(scope="function")
def page():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=_HEADLESS)
        context = browser.new_context()
        pg = context.new_page()
        yield pg
        context.close()
        browser.close()


@pytest.fixture(scope="session")
def credentials():
    """Provides test account credentials from env vars set by the runner."""
    return {
        "username": os.getenv("BTA_USERNAME", ""),
        "password": os.getenv("BTA_PASSWORD", ""),
    }
