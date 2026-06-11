"""
/api/devices — returns current Tailscale peer list.
"""
from fastapi import APIRouter
from agent.tools.tailscale import get_tailscale_devices

router = APIRouter()


@router.get("/devices")
def list_devices():
    """Returns all devices visible on the Tailscale network."""
    return {"devices": get_tailscale_devices()}
