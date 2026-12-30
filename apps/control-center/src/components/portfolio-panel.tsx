import {
  filters,
  INTERNAL_GATES,
  outOfDate,
  PRODUCT_GATES,
  readPortfolio,
  unsettled,
  type PortfolioView,
  type Project,
} from "@hl-bos/ace";

import { C } from "@/components/presence-style";
import { Card, Empty } from "@/components/ui";
import { repoStatus } from "@/lib/git";
import { githubReader } from "@/lib/github";

const small = { fontSize: 12, color: C.muted, margin: "3px 0", lineHeight: 1.5 };
const item = {
  padding: "10px 0",
  borderBottom: "1px solid #1c2128",
  overflowWrap: "anywhere" as const,
};
const head = { fontSize: 13, margin: "16px 0 4px" };
const words = (s: string) => s.replaceAll("_", " ");
const when = (iso: string) => `${iso.slice(0, 16).replace("T", " ")} UTC`;

/** The private mailbox sits beside this repository, under the same GitHub account. */
async function load(): Promise<{ view: PortfolioView; repo: string } | string> {
  const get = await githubReader();
  if (!get) return "GitHub is not connected, so the portfolio cannot be read.";
  const owner = (await repoStatus()).slug?.split("/")[0];
  if (!owner) return "This folder is not linked to a GitHub repository.";
  const repo = `${owner}/Hlg-bridge`;
  try {
    return { view: await readPortfolio(get, repo, new Date()), repo };
  } catch (e) {
    const why = (e as Error).message;
    return /GitHub 40[134]/.test(why)
      ? "Your GitHub token cannot read the private mailbox. On the Connect page, use a token that includes it."
      : `The portfolio could not be read. ${why}`;
  }
}

/** Only web links become links; the file is edited by hand. */
function Out({ href, children }: { href: string | undefined; children: string }) {
  return href?.startsWith("https://") ? (
    <a href={href} style={{ color: C.link }} target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : null;
}

function readiness(p: Project): string {
  const total = p.kind === "internal" ? INTERNAL_GATES.length : PRODUCT_GATES.length;
  const settled = `${total - unsettled(p).length} of ${total}`;
  if (p.kind === "candidate") return "Candidate, adoption not approved";
  if (p.kind === "internal") return `Operational readiness: ${settled} settled`;
  const money = p.revenue
    ? `$${(p.revenue.amountCents / 100).toFixed(2)} (source: ${p.revenue.source})`
    : "not recorded";
  return `Deployment ready: ${p.deploymentReady ? "evidence recorded" : "not recorded"} · Commercially ready: ${settled} gates · Revenue: ${money}`;
}

export async function PortfolioPanel() {
  const loaded = await load();
  if (typeof loaded === "string")
    return (
      <Card title="Portfolio">
        <Empty>{loaded}</Empty>
      </Card>
    );
  const { view, repo } = loaded;
  const { projects, approvals = [] } = view.data;
  const issue = (n: number) => `https://github.com/${repo}/issues/${n}`;
  const blocked = projects.flatMap((p) =>
    p.tasks.filter((t) => t.blocker).map((t) => ({ p, t })),
  );

  const queued = projects.flatMap((p) =>
    p.tasks
      .filter((t) => t.loop && ["exception", "owner_gate"].includes(t.loop.stage))
      .map((t) => ({ p, t })),
  );

  return (
    <Card
      title="Portfolio"
      sub={`Read from GitHub ${when(view.readAt)}. Record last changed: ${view.recordChangedAt ? when(view.recordChangedAt) : "unknown"}. Deployment status is not read from any host.`}
    >
      {view.unknown.length ? (
        <p style={small}>
          {view.unknown.length} pull request link(s) could not be checked, so their
          state is unknown.
        </p>
      ) : null}

      <h3 style={head}>Waiting on you</h3>
      {approvals.length + view.needsOwner.length === 0 ? (
        <Empty>Nothing recorded.</Empty>
      ) : null}
      {approvals.map((a) => (
        <div key={a.question} style={item}>
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{a.question}</div>
          <p style={small}>
            Approving: {a.effect} <Out href={a.link}>Open</Out>
          </p>
        </div>
      ))}
      {view.needsOwner.length ? (
        <details>
          <summary style={{ ...small, cursor: "pointer" }}>
            {view.needsOwner.length} mailbox item(s) labelled needs owner. A label can
            be out of date.
          </summary>
          {view.needsOwner.map((i) => (
            <p key={i.number} style={small}>
              <Out href={issue(i.number)}>{`#${i.number}`}</Out> {i.title}
            </p>
          ))}
        </details>
      ) : null}

      <h3 style={head}>Exception queue</h3>
      {queued.length === 0 ? <Empty>Empty.</Empty> : null}
      {queued.map(({ p, t }) => (
        <p key={`${p.name}/${t.title}`} style={{ ...small, ...item }}>
          {p.name}: {t.title}. {words(t.loop!.stage)}: {t.loop!.nextAction}
        </p>
      ))}

      <h3 style={head}>Blocked</h3>
      {blocked.length === 0 ? <Empty>Nothing recorded.</Empty> : null}
      {blocked.map(({ p, t }) => (
        <p key={`${p.name}/${t.title}`} style={{ ...small, ...item }}>
          {p.name}: {t.title}. {t.blocker}
        </p>
      ))}

      <h3 style={head}>Projects</h3>
      {projects.map((p) => (
        <details key={p.name} style={item}>
          <summary style={{ fontSize: 13.5, cursor: "pointer" }}>
            {p.name}
            {p.tasks.some((t) => outOfDate(t, view.merged))
              ? " · record out of date"
              : ""}
          </summary>
          <p style={small}>{readiness(p)}</p>
          {p.tasks.map((t) => {
            const stale = outOfDate(t, view.merged);
            return (
              <div key={t.title} style={{ marginTop: 8 }}>
                <div style={{ fontSize: 13 }}>
                  {t.title}: {words(t.state)}
                </div>
                <p style={small}>
                  Next: {t.nextAction ?? "not recorded"}{" "}
                  <Out href={t.evidence}>Evidence</Out>{" "}
                  {t.issue ? (
                    <Out href={issue(t.issue)}>{`Mailbox #${t.issue}`}</Out>
                  ) : null}
                </p>
                {t.loop ? (
                  <p style={small}>
                    Loop: {words(t.loop.stage)}, with {t.loop.owner}.{" "}
                    {t.loop.nextAction}
                    {t.loop.history.length
                      ? ` Last: ${when(t.loop.history.at(-1)!.at)}, ${t.loop.history.at(-1)!.note}`
                      : ""}
                  </p>
                ) : null}
                {t.evidence && view.unknown.includes(t.evidence) ? (
                  <p style={small}>Evidence not checked: state unknown.</p>
                ) : null}
                {stale ? <p style={{ ...small, color: "#d29922" }}>{stale}</p> : null}
              </div>
            );
          })}
        </details>
      ))}

      <h3 style={head}>Market readiness</h3>
      {Object.entries(filters(projects)).map(([name, found]) => (
        <p key={name} style={small}>
          {name}: {found.join(", ") || "none"}
        </p>
      ))}
    </Card>
  );
}
