import { explainScore } from "@hl-bos/agency-os";

import { claimAction, draftAction, notFitAction, verifyAction } from "@/actions/agency";
import { Banner, Empty, Page, btn, primary } from "@/components/agency-ui";
import { C, input } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

export default async function Prospects({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string; all?: string }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const scoreOf = (id: string) => s.scores.find((x) => x.companyId === id);
  const sorted = [...s.companies]
    .filter((c) => !c.disqualified)
    .sort((a, b) => (scoreOf(b.id)?.value ?? -1) - (scoreOf(a.id)?.value ?? -1));
  const shown = q.all ? sorted : sorted.slice(0, 25);

  return (
    <Page
      title="Prospects"
      intro="Best fit first. Every score shows its reasons; anything not known is left out, never counted as zero. A fact imported from a list or the census is only an inference until you verify it with a source link."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />
      {shown.length === 0 ? (
        <Card title="No prospects yet">
          <Empty>Add some on the Today page.</Empty>
        </Card>
      ) : (
        shown.map((c) => {
          const sc = scoreOf(c.id);
          const contacts = s.contacts.filter((x) => x.companyId === c.id);
          return (
            <Card
              key={c.id}
              title={`${c.legalName}${c.city ? ` · ${c.city}` : ""}${c.region ? `, ${c.region}` : ""}`}
              sub={
                sc
                  ? sc.value === null
                    ? "Fit: not enough known to score"
                    : `Fit ${sc.value}/100`
                  : "Not scored"
              }
            >
              {sc ? (
                <p
                  style={{
                    margin: "0 0 10px",
                    color: C.muted,
                    fontSize: 12.5,
                    lineHeight: 1.6,
                  }}
                >
                  {explainScore(sc)}
                </p>
              ) : null}
              <ul
                style={{
                  margin: "0 0 10px",
                  paddingLeft: 18,
                  fontSize: 12.5,
                  lineHeight: 1.7,
                }}
              >
                {c.facts.map((f, i) => (
                  <li key={i}>
                    <span style={{ color: f.kind === "verified" ? C.green : C.yellow }}>
                      {f.kind}
                    </span>{" "}
                    · {f.statement}
                    {f.sourceUrl ? (
                      <>
                        {" "}
                        ·{" "}
                        <a
                          href={f.sourceUrl}
                          style={{ color: C.link }}
                          target="_blank"
                          rel="noreferrer"
                        >
                          source
                        </a>
                      </>
                    ) : null}
                    {f.kind === "inferred" ? (
                      <form
                        action={verifyAction}
                        style={{ display: "inline-flex", gap: 6, marginLeft: 8 }}
                      >
                        <input type="hidden" name="company" value={c.id} />
                        <input type="hidden" name="fact" value={i} />
                        <input
                          name="url"
                          placeholder="https://… where you confirmed it"
                          style={{
                            ...input,
                            width: 240,
                            padding: "3px 6px",
                            fontSize: 12,
                          }}
                        />
                        <button style={{ ...btn, padding: "3px 8px" }}>Verify</button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
              {contacts.map((ct) => (
                <div
                  key={ct.id}
                  style={{
                    fontSize: 13,
                    display: "flex",
                    gap: 10,
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <span>
                    {ct.fullName ?? "Contact"}
                    {ct.roleTitle ? `, ${ct.roleTitle}` : ""} · {ct.email ?? "no email"}
                  </span>
                  {ct.email && !s.suppressions.some((x) => x.email === ct.email) ? (
                    <form action={draftAction}>
                      <input type="hidden" name="company" value={c.id} />
                      <input type="hidden" name="contact" value={ct.id} />
                      <button style={primary}>Write a message for my approval</button>
                    </form>
                  ) : (
                    <span style={{ color: C.red }}>do not contact</span>
                  )}
                </div>
              ))}
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                {!c.claimedBy ? (
                  <form action={claimAction}>
                    <input type="hidden" name="company" value={c.id} />
                    <button style={btn}>Claim for HSCS</button>
                  </form>
                ) : (
                  <span style={{ color: C.muted, fontSize: 12.5 }}>
                    Claimed by {c.claimedBy}
                  </span>
                )}
                <form action={notFitAction} style={{ display: "flex", gap: 6 }}>
                  <input type="hidden" name="company" value={c.id} />
                  <input
                    name="why"
                    placeholder="Why it is not a fit"
                    style={{ ...input, width: 200, padding: "4px 6px", fontSize: 12 }}
                  />
                  <button style={btn}>Not a fit</button>
                </form>
              </div>
            </Card>
          );
        })
      )}
      {!q.all && sorted.length > 25 ? (
        <a href="/agency/prospects?all=1" style={{ color: C.link, fontSize: 13 }}>
          Show all {sorted.length}
        </a>
      ) : null}
    </Page>
  );
}
