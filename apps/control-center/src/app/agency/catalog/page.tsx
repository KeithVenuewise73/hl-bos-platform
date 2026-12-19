import { LAUNCH_OFFERS, dollars, offers } from "@hl-bos/agency-os";

import {
  offerApproveAction,
  offerRevokeAction,
  offerSaveAction,
} from "@/actions/agency";
import { Banner, Page, btn, primary } from "@/components/agency-ui";
import { C, input } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const list = offers(s);
  return (
    <Page
      title="Launch catalog and pricing"
      intro="Review, edit and approve each proposed offering. Every offer starts provisional. Approving here lets you build and approve proposals in this local environment. It activates nothing in production, never puts a price in an outreach message, and any edit withdraws the approval."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />
      {list.map((o) => {
        const base = LAUNCH_OFFERS.find((x) => x.id === o.id)!;
        return (
          <Card
            key={o.id}
            title={o.name}
            sub={`${o.status === "approved" ? `Approved by ${o.approvedBy}` : "Provisional: not approved"}${o.customQuote ? " · custom quote (no list price)" : ""} · service: ${o.serviceId.replace(/_/g, " ")}`}
          >
            <form
              action={offerSaveAction}
              style={{ display: "grid", gap: 8, maxWidth: 560 }}
            >
              <input type="hidden" name="offer" value={o.id} />
              {o.components.map((k) => {
                const orig = base.components.find((x) => x.id === k.id);
                return (
                  <label key={k.id} style={{ fontSize: 13 }}>
                    {k.label} ({k.billing.replace(/_/g, " ")}) in dollars
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input
                        name={`price_${k.id}`}
                        defaultValue={
                          k.amountCents !== undefined ? k.amountCents / 100 : ""
                        }
                        placeholder="not set"
                        style={{ ...input, width: 140 }}
                      />
                      <label style={{ color: C.muted }}>
                        <input
                          type="checkbox"
                          name={`from_${k.id}`}
                          defaultChecked={!!k.from}
                        />{" "}
                        starting price ("from")
                      </label>
                      {orig?.amountCents !== undefined &&
                      orig.amountCents !== k.amountCents ? (
                        <span style={{ color: C.muted, fontSize: 12 }}>
                          launch list: {dollars(orig.amountCents)}
                        </span>
                      ) : null}
                    </div>
                  </label>
                );
              })}
              <label style={{ fontSize: 13 }}>
                Payment terms (required to approve)
                <textarea
                  name="terms"
                  defaultValue={o.paymentTerms}
                  rows={2}
                  style={{ ...input, width: "100%" }}
                />
              </label>
              <div>
                <button style={btn}>Save changes</button>
              </div>
            </form>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              {o.status === "approved" ? (
                <form action={offerRevokeAction}>
                  <input type="hidden" name="offer" value={o.id} />
                  <button style={btn}>Withdraw approval</button>
                </form>
              ) : (
                <form action={offerApproveAction}>
                  <input type="hidden" name="offer" value={o.id} />
                  <button style={primary}>
                    Approve for proposals (this environment)
                  </button>
                </form>
              )}
            </div>
          </Card>
        );
      })}
    </Page>
  );
}
