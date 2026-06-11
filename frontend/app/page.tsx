"use client";
import { useCallback, useState } from "react";
import DeviceList from "@/components/DeviceList";
import RunForm from "@/components/RunForm";
import RunList from "@/components/RunList";
import LogStream from "@/components/LogStream";

interface RunDetail {
  id: string;
  status: string;
  target_url: string;
  test_suite: string;
  devices: string;
  created_at: string;
  summary?: string;
  logs?: { ts: string; level: string; message: string }[];
}

export default function Dashboard() {
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<RunDetail | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRunCreated = (runId: string) => {
    setActiveRunId(runId);
    setActiveRun(null);
    setIsStreaming(true);
    setRefreshTrigger((n) => n + 1);
  };

  const handleSelectRun = async (runId: string) => {
    setActiveRunId(runId);
    setIsStreaming(false);
    try {
      const res = await fetch(`/api/runs/${runId}`);
      const data: RunDetail = await res.json();
      setActiveRun(data);
      // If still running, switch to live stream
      if (data.status === "pending" || data.status === "running") {
        setIsStreaming(true);
      }
    } catch {
      // silent
    }
  };

  const handleStreamDone = useCallback(() => {
    setIsStreaming(false);
    setRefreshTrigger((n) => n + 1);
    // Reload run detail
    if (activeRunId) handleSelectRun(activeRunId);
  }, [activeRunId]);

  return (
    <>
      {/* ── Header ── */}
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">🤖</div>
          <div>
            <div className="header-title">Beta Test Agent</div>
            <div className="header-subtitle">AI-powered Playwright testing · Tailscale network</div>
          </div>
        </div>
        <div className="header-status">
          <span style={{ color: "var(--green)", fontSize: "0.6rem" }}>●</span>
          Agent Ready
        </div>
      </header>

      {/* ── Main ── */}
      <div className="main-content">
        {/* ── Sidebar ── */}
        <aside className="sidebar">
          <DeviceList />
          <RunForm onRunCreated={handleRunCreated} />
        </aside>

        {/* ── Panel ── */}
        <main className="panel">
          {/* Run history */}
          <div className="card" style={{ padding: "1rem" }}>
            <div className="card-title">Run History</div>
            <RunList
              activeRunId={activeRunId}
              onSelect={handleSelectRun}
              refreshTrigger={refreshTrigger}
            />
          </div>

          {/* Active run detail */}
          {activeRunId && (
            <div className="card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "1rem",
                }}
              >
                <h2 style={{ fontSize: "1rem" }}>Run Detail</h2>
                {activeRun && (
                  <span className={`badge ${activeRun.status}`}>
                    <span className="badge-dot" />
                    {activeRun.status}
                  </span>
                )}
              </div>

              {/* Meta */}
              {activeRun && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.5rem",
                    marginBottom: "1rem",
                  }}
                >
                  {[
                    ["Target URL", activeRun.target_url],
                    ["Test Suite", activeRun.test_suite],
                    ["Devices", activeRun.devices],
                    ["Started", new Date(activeRun.created_at).toLocaleString()],
                  ].map(([label, value]) => (
                    <div key={label} style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        {label}
                      </span>
                      <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontFamily: "JetBrains Mono, monospace", wordBreak: "break-all" }}>
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Live log stream */}
              {isStreaming && activeRunId && (
                <LogStream
                  runId={activeRunId}
                  isLive={isStreaming}
                  onDone={handleStreamDone}
                />
              )}

              {/* Past logs */}
              {!isStreaming && activeRun?.logs && activeRun.logs.length > 0 && (
                <div>
                  <div style={{ marginBottom: "0.5rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    Agent Output
                  </div>
                  <div className="log-terminal" id="log-terminal-static">
                    {activeRun.logs.map((log, i) => (
                      <span
                        key={i}
                        className={`log-line ${
                          log.level === "error" ? "error" : log.message.toLowerCase().startsWith("[run complete") ? "done" : ""
                        }`}
                      >
                        {log.message}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state when just selected a completed run with no logs */}
              {!isStreaming && (!activeRun?.logs || activeRun.logs.length === 0) && activeRun?.status !== "pending" && (
                <div className="empty-state" style={{ padding: "1.5rem" }}>
                  <span className="empty-state-icon">📋</span>
                  <span className="empty-state-title">No logs available</span>
                </div>
              )}
            </div>
          )}

          {/* Landing empty state */}
          {!activeRunId && (
            <div className="card">
              <div className="empty-state" style={{ padding: "3rem" }}>
                <span className="empty-state-icon">🚀</span>
                <span className="empty-state-title">Ready to test</span>
                <span className="empty-state-desc">
                  Enter a target URL and hit &quot;Run Tests&quot; to dispatch the agent across your Tailscale network.
                </span>
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
