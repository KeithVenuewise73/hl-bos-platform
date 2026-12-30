import type { CSSProperties, ReactNode } from "react";

import { C, input, label } from "@/components/presence-style";

export const btn: CSSProperties = {
  background: "#21262d",
  border: `1px solid ${C.border}`,
  borderRadius: 6,
  color: C.text,
  padding: "6px 12px",
  fontSize: 12.5,
  cursor: "pointer",
};
export const primary: CSSProperties = {
  ...btn,
  background: "#1f6feb",
  borderColor: "#1f6feb",
};

export function Banner({ msg, err }: { msg?: string; err?: string }) {
  if (!msg && !err) return null;
  return (
    <div
      role="status"
      style={{
        border: `1px solid ${err ? C.red : C.green}`,
        color: err ? C.red : C.green,
        borderRadius: 8,
        padding: "10px 14px",
        marginBottom: 16,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      {err ?? msg}
    </div>
  );
}

export function Page({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px 64px" }}>
      <nav
        style={{
          fontSize: 13,
          display: "flex",
          flexWrap: "wrap",
          gap: "8px 16px",
          marginBottom: 12,
        }}
      >
        <a href="/" style={{ color: C.link, textDecoration: "none" }}>
          ← Console
        </a>
        <a href="/agency" style={{ color: C.link, textDecoration: "none" }}>
          Today
        </a>
        <a href="/agency/prospects" style={{ color: C.link, textDecoration: "none" }}>
          Prospects
        </a>
        <a href="/agency/recruitment" style={{ color: C.link, textDecoration: "none" }}>
          Recruitment
        </a>
        <a href="/agency/drafts" style={{ color: C.link, textDecoration: "none" }}>
          Messages
        </a>
        <a href="/agency/pipeline" style={{ color: C.link, textDecoration: "none" }}>
          Pipeline
        </a>
        <a href="/agency/catalog" style={{ color: C.link, textDecoration: "none" }}>
          Catalog
        </a>
        <a href="/agency/settings" style={{ color: C.link, textDecoration: "none" }}>
          Settings
        </a>
      </nav>
      <h1 style={{ margin: "0 0 4px", fontSize: 22 }}>{title}</h1>
      <p style={{ margin: "0 0 18px", color: C.muted, fontSize: 13, lineHeight: 1.6 }}>
        {intro}
      </p>
      {children}
    </main>
  );
}

export function Field({
  name,
  text,
  ...rest
}: { name: string; text: string } & Record<string, unknown>) {
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={label} htmlFor={name}>
        {text}
      </label>
      <input id={name} name={name} style={input} {...rest} />
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p style={{ margin: 0, color: C.muted, fontSize: 13, lineHeight: 1.6 }}>
      {children}
    </p>
  );
}
