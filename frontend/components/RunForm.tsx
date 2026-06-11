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
  const [headless, setHeadless] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
          headless,
          username: username.trim() || null,
          password: password || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail ?? "Failed to start run");
      }

      const data = await res.json();
      onRunCreated(data.run_id);
      setTargetUrl("");
      setUsername("");
      setPassword("");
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

        {/* Target URL */}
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

        {/* Test Suite */}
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

        {/* Devices */}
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

        {/* Divider */}
        <div className="divider" />

        {/* Credentials */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <span className="form-label" style={{ marginBottom: "0.1rem" }}>
            Test Account <span style={{ color: "var(--text-muted)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(optional)</span>
          </span>
          <div className="form-group">
            <label className="form-label" htmlFor="username" style={{ fontSize: "0.7rem" }}>Username / Email</label>
            <input
              id="username"
              className="form-input"
              type="text"
              placeholder="admin@example.com"
              value={username}
              autoComplete="off"
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password" style={{ fontSize: "0.7rem" }}>Password</label>
            <div style={{ position: "relative" }}>
              <input
                id="password"
                className="form-input"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                autoComplete="new-password"
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: "2.5rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: "absolute",
                  right: "0.625rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  padding: "0.1rem",
                }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="divider" />

        {/* Headless toggle */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)" }}>
              {headless ? "🖥️  Headless" : "🪟  Headed"}
            </span>
            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
              {headless ? "No visible browser window" : "Opens a browser window locally"}
            </span>
          </div>
          <button
            id="headless-toggle"
            type="button"
            onClick={() => setHeadless((v) => !v)}
            style={{
              width: "44px",
              height: "24px",
              borderRadius: "99px",
              border: "none",
              cursor: "pointer",
              background: headless ? "var(--border-strong)" : "var(--accent)",
              position: "relative",
              transition: "background 0.2s",
              flexShrink: 0,
            }}
            aria-pressed={!headless}
            aria-label="Toggle headed mode"
          >
            <span
              style={{
                position: "absolute",
                top: "3px",
                left: headless ? "3px" : "23px",
                width: "18px",
                height: "18px",
                borderRadius: "50%",
                background: "#fff",
                transition: "left 0.2s",
                boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
              }}
            />
          </button>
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

