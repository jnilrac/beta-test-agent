"""
Tailscale tool — discovers devices on the Tailscale network.
"""
import json
import subprocess
from typing import Any


def get_tailscale_devices() -> list[dict[str, Any]]:
    """Returns a list of devices currently visible on the Tailscale network.

    Each device has: name, ip, os, status (online/offline).
    iOS devices are flagged as requiring manual review since Playwright
    cannot automate real iOS browsers remotely.
    """
    try:
        result = subprocess.run(
            ["tailscale", "status", "--json"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        data = json.loads(result.stdout)
        peers = data.get("Peer", {})
        devices = []
        for _, peer in peers.items():
            name = peer.get("HostName", "unknown")
            ips = peer.get("TailscaleIPs", ["?"])
            os_name = peer.get("OS", "unknown")
            online = peer.get("Online", False)

            devices.append(
                {
                    "name": name,
                    "ip": ips[0] if ips else "?",
                    "os": os_name,
                    "status": "online" if online else "offline",
                    "manual_review": os_name.lower() in ("ios", "android"),
                }
            )
        return devices
    except Exception as exc:
        return [{"error": str(exc)}]
