"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Job =
  | { state: "idle" }
  | {
      state: "running" | "finished" | "failed";
      done: number;
      total: number;
      error?: string;
    };

const btn: React.CSSProperties = {
  background: "#4493f8",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  padding: "8px 14px",
  fontSize: 13,
  cursor: "pointer",
};

const SOURCES = [
  {
    key: "npm" as const,
    title: "npm packages",
    blurb:
      "Reusable JavaScript/TypeScript packages and how many people install them. About 10 minutes.",
  },
  {
    key: "github" as const,
    title: "GitHub repositories",
    blurb:
      "Open-source projects across the HLG business areas. Can take 1–2 hours. Needs GitHub to be reachable from this computer.",
  },
];

export function FetchDiscovery() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Record<"github" | "npm", Job>>({
    github: { state: "idle" },
    npm: { state: "idle" },
  });
  const [msg, setMsg] = useState<string | null>(null);

  const poll = useCallback(async () => {
    try {
      const r = await fetch("/api/discovery/status", { cache: "no-store" });
      const j = (await r.json()) as { ok: boolean; github: Job; npm: Job };
      if (j.ok) setJobs({ github: j.github, npm: j.npm });
    } catch {
      /* the next poll will try again */
    }
  }, []);

  useEffect(() => {
    void poll();
  }, [poll]);

  const anyRunning = jobs.github.state === "running" || jobs.npm.state === "running";
  useEffect(() => {
    if (!anyRunning) return;
    const t = setInterval(() => void poll(), 5000);
    return () => clearInterval(t);
  }, [anyRunning, poll]);

  async function start(source: "github" | "npm") {
    setMsg(null);
    const r = await fetch("/api/discovery/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source }),
    });
    const j = (await r.json()) as { ok: boolean; error?: string };
    if (!j.ok) setMsg(j.error ?? "Could not start.");
    await poll();
  }

  return (
    <div>
      {SOURCES.map((s) => {
        const job = jobs[s.key];
        return (
          <div
            key={s.key}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              padding: "10px 0",
              borderBottom: "1px solid #232a33",
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, color: "#e6edf3" }}>{s.title}</div>
              <div style={{ fontSize: 12.5, color: "#8b949e" }}>{s.blurb}</div>
              {job.state === "running" ? (
                <div style={{ fontSize: 12.5, color: "#d29922", marginTop: 4 }}>
                  Running: {job.done} of {job.total || "…"} searches done. You can leave
                  this page; it keeps going.
                </div>
              ) : null}
              {job.state === "finished" ? (
                <div style={{ fontSize: 12.5, color: "#3fb950", marginTop: 4 }}>
                  Finished: {job.done} searches. Refresh to see the new results.
                </div>
              ) : null}
              {job.state === "failed" ? (
                <div style={{ fontSize: 12.5, color: "#f85149", marginTop: 4 }}>
                  {job.error ?? "It did not finish."}
                </div>
              ) : null}
            </div>
            <button
              style={{ ...btn, opacity: job.state === "running" ? 0.5 : 1 }}
              disabled={job.state === "running"}
              onClick={() => void start(s.key)}
            >
              {job.state === "running" ? "Running…" : "Fetch"}
            </button>
          </div>
        );
      })}
      {msg ? <p style={{ color: "#f85149", fontSize: 12.5 }}>{msg}</p> : null}
      {(jobs.github.state === "finished" || jobs.npm.state === "finished") &&
      !anyRunning ? (
        <p style={{ marginTop: 10 }}>
          <button style={btn} onClick={() => router.refresh()}>
            Show the new results
          </button>
        </p>
      ) : null}
    </div>
  );
}
