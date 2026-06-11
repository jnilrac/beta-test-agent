"""
Aggregation tool — collates per-device results into a run summary.
"""
from typing import Any


def aggregate_results(device_results: list[dict[str, Any]]) -> dict[str, Any]:
    """Aggregates per-device test results into an overall run summary.

    Args:
        device_results: List of result dicts from run_playwright_test.

    Returns a summary dict with overall status, pass/fail counts, and per-device breakdown.
    """
    total = len(device_results)
    passed = sum(1 for r in device_results if r.get("status") == "passed")
    failed = sum(1 for r in device_results if r.get("status") == "failed")
    errors = sum(1 for r in device_results if r.get("status") == "error")
    manual = sum(1 for r in device_results if r.get("status") == "manual_review_required")

    if failed > 0 or errors > 0:
        overall = "failed"
    elif passed == 0 and manual == total:
        overall = "manual_review_required"
    else:
        overall = "passed"

    return {
        "overall_status": overall,
        "total_devices": total,
        "passed": passed,
        "failed": failed,
        "errors": errors,
        "manual_review": manual,
        "devices": device_results,
    }
