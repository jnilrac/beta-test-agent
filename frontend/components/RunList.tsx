"use client";
import { useEffect, useState, useCallback } from "react";

interface Run {
  id: string;
  created_at: string;
  status: string;
  target_url: string;
  test_suite: string;
  devices: string;
  report_url?: string | null;
  summary?: string;
}

interface RunListProps {
  activeRunId: string | null;
  onSelect: (runId: string) => void;
  refreshTrigger: number;
}

const STATUS_ICON: Record<string, string> = {
  passed: "✅",
  failed: "❌",
  error: "🔥",
  running: "⚙️",
  pending: "⏳",
};

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

function shortUrl(url: string) {
  try {
    const u = new URL(url);
    return u.hostname + (u.port ? `:${u.port}` : "");
  } catch {
    return url.slice(0, 32);
  }
}

export default function RunList({ activeRunId, onSelect, refreshTrigger }: RunListProps) {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRuns = useCallback(async () => {
    try {
      const res = await fetch("/api/runs");
      const data: Run[] = await res.json();
      setRuns(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns, refreshTrigger]);

  // Poll while any run is in progress
  useEffect(() => {
    const hasLive = runs.some((r) => r.status === "pending" || r.status === "running");
    if (!hasLive) return;
    const t = setInterval(fetchRuns, 2000);
    return () => clearInterval(t);
  }, [runs, fetchRuns]);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "1.5rem" }}>
        <span className="spinner" />
      </div>
    );
  }

  if (runs.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-state-icon">🧪</span>
        <span className="empty-state-title">No runs yet</span>
        <span className="empty-state-desc">Submit a test run using the form above.</span>
      </div>
    );
  }

  return (
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {runs.map((run) => (
          <div key={run.id} style={{ display: "flex", flexDirection: "column", gap: "0" }}>
            <div
              id={`run-${run.id.slice(0, 8)}`}
              className={`run-item ${run.id === activeRunId ? "active" : ""}`}
              onClick={() => onSelect(run.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && onSelect(run.id)}
            >
              <div
                className="run-item-icon"
                style={{
                  background:
                    run.status === "passed"
                      ? "rgba(34,213,140,0.12)"
                      : run.status === "failed" || run.status === "error"
                      ? "rgba(255,92,106,0.12)"
                      : "rgba(99,120,255,0.12)",
                }}
              >
                {STATUS_ICON[run.status] ?? "⏳"}
              </div>
              <div className="run-item-body">
                <span className="run-item-url">{shortUrl(run.target_url)}</span>
                <span className="run-item-meta">
                  {run.test_suite} · {relativeTime(run.created_at)}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                <span className={`badge ${run.status}`}>{run.status}</span>
                {run.report_url && (
                  <a
                    href={run.report_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Open HTML test report"
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      color: "var(--accent-light)",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: "3px",
                      padding: "2px 6px",
                      background: "rgba(99,120,255,0.10)",
                      borderRadius: "4px",
                      border: "1px solid rgba(99,120,255,0.2)",
                      whiteSpace: "nowrap",
                      transition: "background 0.15s",
                    }}
                  >
                    📊 Report
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
  );
}
