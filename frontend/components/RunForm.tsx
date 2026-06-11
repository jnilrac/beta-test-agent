"use client";
import { useState } from "react";

interface RunFormProps {
  onRunCreated: (runId: string) => void;
}

const TEST_SUITES = [
  { value: "basic_smoke", label: "Basic Smoke — page load, title, console errors" },
];

export default function RunForm({ onRunCreated }: RunFormProps) {
  const [targetUrl, setTargetUrl] = useState("");
  const [testSuite, setTestSuite] = useState("basic_smoke");
  const [devices, setDevices] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) {
      setError("Target URL is required.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const deviceList =
        devices.trim() === "all"
          ? ["all"]
          : devices.split(",").map((d) => d.trim()).filter(Boolean);

      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_url: targetUrl.trim(),
          test_suite: testSuite,
          devices: deviceList,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail ?? "Failed to start run");
      }

      const data = await res.json();
      onRunCreated(data.run_id);
      setTargetUrl("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-title">New Test Run</div>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
        <div className="form-group">
          <label className="form-label" htmlFor="target-url">Target URL</label>
          <input
            id="target-url"
            className="form-input"
            type="url"
            placeholder="https://your-app.tailnet.ts.net"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="test-suite">Test Suite</label>
          <select
            id="test-suite"
            className="form-select"
            value={testSuite}
            onChange={(e) => setTestSuite(e.target.value)}
          >
            {TEST_SUITES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="devices">Devices</label>
          <input
            id="devices"
            className="form-input"
            type="text"
            placeholder="all  (or comma-separated names)"
            value={devices}
            onChange={(e) => setDevices(e.target.value)}
          />
        </div>

        {error && (
          <p style={{ color: "var(--red)", fontSize: "0.8rem", margin: 0 }}>{error}</p>
        )}

        <button
          id="run-submit-btn"
          type="submit"
          className="btn btn-primary btn-full"
          disabled={loading}
        >
          {loading ? <><span className="spinner" /> Starting…</> : "▶ Run Tests"}
        </button>
      </form>
    </div>
  );
}
