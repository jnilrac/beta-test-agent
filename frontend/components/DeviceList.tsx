"use client";
import { useEffect, useState } from "react";

interface Device {
  name: string;
  ip: string;
  os: string;
  status: "online" | "offline";
  manual_review?: boolean;
  error?: string;
}

const OS_ICON: Record<string, string> = {
  linux: "🐧",
  windows: "🪟",
  ios: "📱",
  android: "🤖",
  macos: "🍎",
};

function osIcon(os: string) {
  return OS_ICON[os.toLowerCase()] ?? "💻";
}

export default function DeviceList() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDevices = async () => {
    try {
      const res = await fetch("/api/devices");
      const data = await res.json();
      setDevices(data.devices ?? []);
    } catch {
      // silent — keep stale data
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 10_000);
    return () => clearInterval(interval);
  }, []);

  const online = devices.filter((d) => d.status === "online").length;

  return (
    <div className="card">
      <div className="card-title">
        Network Devices
        {!loading && (
          <span style={{ float: "right", color: "var(--green)", fontWeight: 700 }}>
            {online} online
          </span>
        )}
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "1.5rem" }}>
          <span className="spinner" />
        </div>
      ) : devices.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">📡</span>
          <span className="empty-state-title">No devices found</span>
          <span className="empty-state-desc">Make sure Tailscale is running</span>
        </div>
      ) : (
        devices.map((device) => (
          <div key={device.ip} className="device-item">
            <div className="device-info">
              <span className="device-name">
                {osIcon(device.os)} {device.name}
              </span>
              <span className="device-meta">
                {device.ip}
                {device.manual_review && " · manual only"}
              </span>
            </div>
            <span className={`badge ${device.status}`}>
              <span className="badge-dot" />
              {device.status}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
