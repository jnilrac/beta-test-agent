"use client";
import { useEffect, useRef } from "react";

interface LogStreamProps {
  runId: string;
  isLive: boolean;
  onDone: () => void;
}

const STATUS_ICON: Record<string, string> = {
  passed: "✅",
  failed: "❌",
  error: "🔥",
  running: "⚙️",
  pending: "⏳",
  manual_review_required: "👁️",
};

function classifyLine(line: string): string {
  const lower = line.toLowerCase();
  if (lower.startsWith("[run complete")) return "done";
  if (lower.includes("error") || lower.includes("failed") || lower.includes("exception")) return "error";
  if (lower.includes("warn")) return "warn";
  return "";
}

export default function LogStream({ runId, isLive, onDone }: LogStreamProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<string[]>([]);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!isLive || !runId) return;

    // Clear previous lines
    linesRef.current = [];
    if (containerRef.current) containerRef.current.innerHTML = "";

    const es = new EventSource(`/api/runs/${runId}/stream`);
    esRef.current = es;

    const appendLine = (text: string, cls: string) => {
      if (!containerRef.current) return;
      const span = document.createElement("span");
      span.className = `log-line ${cls}`;
      span.textContent = text;
      containerRef.current.appendChild(span);
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    };

    es.onmessage = (event) => {
      const text = event.data as string;
      const cls = classifyLine(text);
      appendLine(text, cls);
    };

    es.addEventListener("done", (event) => {
      const text = (event as MessageEvent).data as string;
      appendLine(text, "done");
      es.close();
      onDone();
    });

    es.onerror = () => {
      appendLine("[Connection closed]", "warn");
      es.close();
      onDone();
    };

    return () => {
      es.close();
    };
  }, [runId, isLive, onDone]);

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.5rem",
        }}
      >
        <h3 style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
          Agent Output
        </h3>
        {isLive && (
          <span className="badge running">
            <span className="badge-dot" />
            live
          </span>
        )}
      </div>
      <div ref={containerRef} className="log-terminal" id="log-terminal" />
    </div>
  );
}
