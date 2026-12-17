import {
  replyAction,
  approveAction,
  rejectAction,
  sentAction,
  unsubscribeAction,
} from "@/actions/agency";
import { Banner, Empty, Field, Page, btn, primary } from "@/components/agency-ui";
import { C, input } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { prepared } from "@/lib/agency";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

export default async function Messages({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const q = await searchParams;
  const repo = new FileAgencyRepository();
  const s = await repo.load();
  const co = (id: string) =>
    s.companies.find((c) => c.id === id)?.legalName ?? "Unknown company";
  const to = (id: string) => s.contacts.find((c) => c.id === id)?.email ?? "";
  const waiting = s.drafts.filter((d) => d.status === "draft");
  const approved = s.drafts.filter((d) => d.status === "approved");
  const sent = s.drafts.filter((d) => d.status === "sent");

  return (
    <Page
      title="Messages"
      intro="Nothing is sent from here. You approve each message, copy it into your own mailbox, send it yourself, and then tell this screen you did. That keeps a record of who approved what and when."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />

      <Card
        title={`Waiting for your approval (${waiting.length})`}
        sub="Read each one. Approve only what you would be happy to put your name to."
      >
        {waiting.length === 0 ? (
          <Empty>No messages are waiting. Write one from the Prospects page.</Empty>
        ) : (
          waiting.map((d) => (
            <div
              key={d.id}
              style={{ borderTop: `1px solid ${C.border}`, padding: "12px 0" }}
            >
              <div style={{ fontSize: 13, marginBottom: 6 }}>
                <strong>{co(d.companyId)}</strong> · to {to(d.contactId)} · wording{" "}
                <code>{d.template}</code>
              </div>
              <div style={{ fontSize: 13, marginBottom: 4 }}>Subject: {d.subject}</div>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  background: C.field,
                  border: `1px solid ${C.border}`,
                  borderRadius: 6,
                  padding: 12,
                  fontSize: 12.5,
                  margin: "0 0 8px",
                }}
              >
                {d.body}
              </pre>
              <div style={{ display: "flex", gap: 8 }}>
                <form action={approveAction}>
                  <input type="hidden" name="draft" value={d.id} />
                  <button style={primary}>Approve</button>
                </form>
                <form
                  action={rejectAction}
                  style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="draft" value={d.id} />
                  <input
                    name="why"
                    placeholder="Reason"
                    style={{ ...input, width: 220, padding: "4px 6px", fontSize: 12 }}
                  />
                  <button style={btn}>Reject</button>
                </form>
              </div>
            </div>
          ))
        )}
        {waiting.length ? (
          <p style={{ margin: "8px 0 0", color: C.yellow, fontSize: 12 }}>
            This wording is a first draft and has not had legal review. Do not send it
            to anyone until it has.
          </p>
        ) : null}
      </Card>

      <Card
        title={`Approved, ready for you to send (${approved.length})`}
        sub="Copy the text into your own mailbox. Then press “I sent it”."
      >
        {approved.length === 0 ? (
          <Empty>Nothing approved and unsent.</Empty>
        ) : (
          await Promise.all(
            approved.map(async (d) => {
              const p = await prepared(repo, d.id);
              return (
                <div
                  key={d.id}
                  style={{ borderTop: `1px solid ${C.border}`, padding: "12px 0" }}
                >
                  <div style={{ fontSize: 13, marginBottom: 6 }}>
                    <strong>{co(d.companyId)}</strong> · approved by {d.decidedBy}
                  </div>
                  {"error" in p ? (
                    <p style={{ color: C.yellow, fontSize: 13 }}>{p.error}</p>
                  ) : (
                    <>
                      <div style={{ fontSize: 13 }}>To: {p.to}</div>
                      <div style={{ fontSize: 13, marginBottom: 4 }}>
                        Subject: {p.subject}
                      </div>
                      <textarea
                        readOnly
                        rows={16}
                        defaultValue={p.body}
                        style={{ ...input, fontFamily: "monospace" }}
                      />
                    </>
                  )}
                  <form
                    action={sentAction}
                    style={{
                      display: "flex",
                      gap: 8,
                      marginTop: 8,
                      alignItems: "center",
                    }}
                  >
                    <input type="hidden" name="draft" value={d.id} />
                    <input
                      name="note"
                      placeholder="Note (optional)"
                      style={{ ...input, width: 220, padding: "4px 6px", fontSize: 12 }}
                    />
                    <label style={{ fontSize: 12, color: C.muted }}>
                      Follow up in{" "}
                      <input
                        name="days"
                        type="number"
                        defaultValue={5}
                        style={{
                          ...input,
                          width: 56,
                          padding: "3px 6px",
                          display: "inline-block",
                        }}
                      />{" "}
                      days
                    </label>
                    <button style={primary} disabled={"error" in p}>
                      I sent it
                    </button>
                  </form>
                </div>
              );
            }),
          )
        )}
      </Card>

      <Card title={`Sent (${sent.length})`} sub="Sent by you, recorded here.">
        {sent.length === 0 ? (
          <Empty>Nothing sent yet.</Empty>
        ) : (
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <tbody>
              {sent.map((d) => (
                <tr key={d.id} style={{ borderTop: `1px solid ${C.border}` }}>
                  <td style={{ padding: "6px 0" }}>{co(d.companyId)}</td>
                  <td style={{ color: C.muted }}>{d.sentAt?.slice(0, 10)}</td>
                  <td>
                    <form
                      action={replyAction}
                      style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                    >
                      <input type="hidden" name="company" value={d.companyId} />
                      <input
                        name="text"
                        placeholder="Log a reply in a sentence"
                        style={{
                          ...input,
                          width: 260,
                          padding: "3px 6px",
                          fontSize: 12,
                        }}
                      />
                      <button style={btn}>Log reply</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card
        title="Someone asked not to be contacted"
        sub="Adds them to the do-not-contact list today, and rejects anything waiting for them. Do this the same day you get the request."
      >
        <form
          action={unsubscribeAction}
          style={{ display: "flex", gap: 8, alignItems: "flex-end" }}
        >
          <Field name="email" text="Their email address" />
          <Field name="why" text="Note" defaultValue="asked to be removed" />
          <button style={btn}>Add to do-not-contact</button>
        </form>
      </Card>
    </Page>
  );
}
