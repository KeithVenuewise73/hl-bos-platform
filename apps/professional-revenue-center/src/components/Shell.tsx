"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Viewer } from "@/lib/auth-types.ts";
import { logoutAction } from "@/lib/actions.ts";

const MAIN = [
  ["/dashboard", "Home"],
  ["/discover", "Discover"],
  ["/pipeline", "Pipeline"],
  ["/consulting", "Consulting"],
  ["/revenue", "Revenue"],
] as const;
const MORE = [
  ["/platforms", "Platforms"],
  ["/import", "Import"],
  ["/notifications", "Notifications"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
] as const;

export function Shell({
  viewer,
  unread,
  children,
}: {
  viewer: Viewer;
  unread: number;
  children: ReactNode;
}) {
  const top = "/" + (usePathname().split("/")[1] ?? "");
  const active = top === "/opportunities" ? "/discover" : top;
  const link = (h: string, l: string) => (
    <Link
      key={h}
      href={h}
      className={active === h ? "on" : ""}
      aria-current={active === h ? "page" : undefined}
    >
      {l}
      {h === "/notifications" && unread > 0 ? <b className="badge">{unread}</b> : null}
    </Link>
  );
  return (
    <div className="shell">
      <aside className="side" aria-label="Main">
        <div className="brand">
          Revenue Center<small>{viewer.workspaceName}</small>
        </div>
        <nav>{[...MAIN, ...MORE].map(([h, l]) => link(h, l))}</nav>
        <form action={logoutAction}>
          <button className="ghost">Sign out ({viewer.name})</button>
        </form>
      </aside>
      <header className="top">
        <strong>{viewer.workspaceName}</strong>
        <details className="menu">
          <summary aria-label="More">
            ☰{unread > 0 ? <b className="badge">{unread}</b> : null}
          </summary>
          <nav>
            {MORE.map(([h, l]) => link(h, l))}
            <form action={logoutAction}>
              <button className="ghost">Sign out</button>
            </form>
          </nav>
        </details>
      </header>
      <main className="main">{children}</main>
      <nav className="bottom" aria-label="Primary">
        {MAIN.map(([h, l]) => link(h, l))}
      </nav>
    </div>
  );
}
