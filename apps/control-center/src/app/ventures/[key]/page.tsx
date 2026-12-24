import {
  DECISION_LABEL,
  currentProspectus,
  latestDecision,
  renderProspectus,
  type DecisionKind,
} from "@hl-bos/venture-studio/lifecycle";

import { decideAction } from "@/actions/ventures";
import { Banner, Empty, Page, btn, primary } from "@/components/agency-ui";
import { C, input } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { lifecycleRepo } from "@/lib/ventures";

export const dynamic = "force-dynamic";

export default async function Venture({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const { key } = await params;
  const q = await searchParams;
  const s = await lifecycleRepo().load();
  const p = currentProspectus(s, key);
  if (!p)
    return (
      <Page title="Not found" intro="">
        <Empty>There is no prospectus by that name.</Empty>
      </Page>
    );
  const last = latestDecision(s, key);
  return (
    <Page title={p.name} intro={p.concept}>
      <Banner {...q} />
      <Card title="Do you authorize HLG Digital to develop this product?">
        {last ? (
          <p style={{ fontSize: 13, color: C.muted }}>
            Last decision: {DECISION_LABEL[last.decision]} on {last.at.slice(0, 10)}
            {last.prospectusHash === p.hash
              ? ""
              : " (the prospectus has changed since)"}
            .
          </p>
        ) : null}
        <form
          action={decideAction}
          style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
        >
          <input type="hidden" name="key" value={p.key} />
          <input type="hidden" name="hash" value={p.hash} />
          <input
            name="note"
            placeholder="Note (optional)"
            style={{ ...input, width: 260 }}
          />
          {(Object.keys(DECISION_LABEL) as DecisionKind[]).map((d) => (
            <button
              key={d}
              name="decision"
              value={d}
              style={d === "approve" ? primary : btn}
            >
              {DECISION_LABEL[d]}
            </button>
          ))}
        </form>
      </Card>
      <Card title="Prospectus">
        <pre
          style={{ whiteSpace: "pre-wrap", fontSize: 12.5, lineHeight: 1.6, margin: 0 }}
        >
          {renderProspectus(p)}
        </pre>
      </Card>
    </Page>
  );
}
