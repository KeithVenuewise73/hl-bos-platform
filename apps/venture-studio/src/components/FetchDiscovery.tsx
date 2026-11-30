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

interface SignIn {
  connected: boolean;
  login: string | null;
}

const btn: React.CSSProperties = {
  background: "#4493f8",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  padding: "8px 14px",
  fontSize: 13,
  cursor: "pointer",
};
const quiet: React.CSSProperties = {
  ...btn,
  background: "transparent",
  color: "#8b949e",
  border: "1px solid #232a33",
};
const input: React.CSSProperties = {
  background: "#0d1117",
  border: "1px solid #232a33",
  borderRadius: 8,
  color: "#e6edf3",
  padding: "8px 10px",
  fontSize: 13,
  width: "100%",
  boxSizing: "border-box",
};
const dim: React.CSSProperties = { fontSize: 12.5, color: "#8b949e" };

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
      "Open-source projects across the HLG business areas. Can take 1–2 hours. Needs the GitHub sign-in above.",
  },
];

const TOKEN_PAGE = "https://github.com/settings/personal-access-tokens/new";

export function FetchDiscovery() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Record<"github" | "npm", Job>>({
    github: { state: "idle" },
    npm: { state: "idle" },
  });
  const [signIn, setSignIn] = useState<SignIn | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [signInMsg, setSignInMsg] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const poll = useCallback(async () => {
    try {
      const r = await fetch("/api/discovery/status", { cache: "no-store" });
      const j = (await r.json()) as {
        ok: boolean;
        github: Job;
        npm: Job;
        githubSignIn: SignIn;
      };
      if (j.ok) {
        setJobs({ github: j.github, npm: j.npm });
        setSignIn(j.githubSignIn);
      }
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
    if (j.ok) {
      setJobs((cur) => ({ ...cur, [source]: { state: "running", done: 0, total: 0 } }));
    } else {
      setMsg(j.error ?? "Could not start.");
    }
    await poll();
  }

  async function connect() {
    setBusy(true);
    setSignInMsg(null);
    try {
      const r = await fetch("/api/discovery/github-signin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const j = (await r.json()) as {
        ok: boolean;
        error?: string;
        login?: string | null;
      };
      if (j.ok) {
        setToken("");
        setSignInMsg({
          ok: true,
          text: j.login ? `Connected as ${j.login}.` : "Connected.",
        });
      } else {
        setSignInMsg({ ok: false, text: j.error ?? "Could not connect." });
      }
    } catch {
      setSignInMsg({ ok: false, text: "Could not reach the Studio. Try again." });
    } finally {
      setBusy(false);
      await poll();
    }
  }

  async function disconnect() {
    setBusy(true);
    setSignInMsg(null);
    try {
      await fetch("/api/discovery/github-signin", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      setSignInMsg({
        ok: true,
        text: "Signed out. The key was deleted from this computer.",
      });
    } finally {
      setBusy(false);
      await poll();
    }
  }

  return (
    <div>
      <div style={{ padding: "4px 0 14px", borderBottom: "1px solid #232a33" }}>
        <div style={{ fontSize: 13.5, color: "#e6edf3" }}>GitHub sign-in</div>
        {signIn?.connected ? (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              marginTop: 6,
            }}
          >
            <div style={{ fontSize: 12.5, color: "#3fb950" }}>
              Connected{signIn.login ? ` as ${signIn.login}` : ""}. The key is stored
              only on this computer.
            </div>
            <button style={quiet} disabled={busy} onClick={() => void disconnect()}>
              Sign out
            </button>
          </div>
        ) : (
          <div style={{ marginTop: 6 }}>
            <div style={dim}>
              GitHub needs to know who is asking before it will let the Studio search.
              You give it a read-only key, once. It can only read public information.
            </div>
            <ol
              style={{ ...dim, margin: "8px 0 8px 18px", padding: 0, lineHeight: 1.6 }}
            >
              <li>
                <a
                  href={TOKEN_PAGE}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#4493f8" }}
                >
                  Open GitHub&apos;s key page
                </a>{" "}
                and sign in if it asks.
              </li>
              <li>
                Name it <strong>HL Venture Studio</strong>. Choose an expiry (90 days is
                fine).
              </li>
              <li>
                Under <strong>Repository access</strong>, choose{" "}
                <strong>Public repositories (read-only)</strong>. Leave every permission
                off.
              </li>
              <li>
                Press <strong>Generate token</strong>, copy the key, and paste it here.
              </li>
            </ol>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                style={input}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="Paste the key here (starts with github_pat_)"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <button
                style={{ ...btn, opacity: busy || token.trim() === "" ? 0.5 : 1 }}
                disabled={busy || token.trim() === ""}
                onClick={() => void connect()}
              >
                {busy ? "Checking…" : "Connect"}
              </button>
            </div>
            <div style={{ ...dim, marginTop: 6 }}>
              The Studio checks the key with GitHub, then keeps it in your user folder
              on this computer. It is never shown again and never leaves this computer
              except to ask GitHub.
            </div>
          </div>
        )}
        {signInMsg ? (
          <p
            style={{
              fontSize: 12.5,
              margin: "8px 0 0",
              color: signInMsg.ok ? "#3fb950" : "#f85149",
            }}
          >
            {signInMsg.text}
          </p>
        ) : null}
      </div>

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
              <div style={dim}>{s.blurb}</div>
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
