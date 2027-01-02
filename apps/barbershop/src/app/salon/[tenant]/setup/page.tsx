import { openSalon } from "@/lib/salon-page";
import {
  call,
  dollars,
  type Board,
  type Invitation,
  type StaffLogin,
} from "@/lib/salon";
import { Card, Empty, input } from "@/components/ui";
import { ActionForm } from "@/components/SalonScreens";
import { InviteForm } from "@/components/InviteForm";
import { SalonShell } from "@/components/SalonShell";
import {
  addService,
  addStylist,
  configure,
  inviteStaff,
  linkLogin,
  setHours,
  unlinkLogin,
  withdrawInvitation,
} from "../actions";

export const dynamic = "force-dynamic";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function Setup({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const open = await openSalon(tenant);
  if (!open.ok || !open.salon.can.setup) {
    return (
      <SalonShell title="Setup">
        <Card title="Not available">
          <Empty>
            {open.ok ? "Only an owner or admin can change the setup." : open.reason}
          </Empty>
        </Card>
      </SalonShell>
    );
  }
  const { salon, client } = open;
  let board: Board;
  try {
    board = await call<Board>(client, "salon_board", { p_tenant: tenant });
  } catch (e) {
    return (
      <SalonShell title={salon.name}>
        <Card title="Could not read the setup">
          <Empty>{(e as Error).message}</Empty>
        </Card>
      </SalonShell>
    );
  }
  let logins: StaffLogin[] = [];
  let loginProblem: string | null = null;
  try {
    logins = await call<StaffLogin[]>(client, "salon_staff_logins", {
      p_tenant: tenant,
    });
  } catch (e) {
    loginProblem = (e as Error).message;
  }
  let invitations: Invitation[] = [];
  let inviteProblem: string | null = null;
  try {
    invitations = await call<Invitation[]>(client, "salon_staff_invitations", {
      p_tenant: tenant,
    });
  } catch (e) {
    inviteProblem = (e as Error).message;
  }
  const free = logins.filter((l) => l.stylistId === null && l.eligible);
  return (
    <SalonShell title={salon.name}>
      <p>
        <a href={`/salon/${tenant}`} style={{ color: "#58a6ff" }}>
          Back to the book
        </a>
      </p>
      <Card title="Salon">
        <ActionForm action={configure.bind(null, tenant)} submit="Save salon">
          <input
            aria-label="Salon name"
            name="name"
            required
            defaultValue={salon.name}
            style={input}
          />
          <select
            aria-label="How the salon works"
            name="model"
            defaultValue={salon.model}
            style={input}
          >
            <option value="employee">Employees</option>
            <option value="chair_rental">Chair rental</option>
            <option value="mixed">Both</option>
          </select>
          <input
            aria-label="Time zone"
            name="timezone"
            required
            defaultValue={salon.timezone}
            style={input}
          />
        </ActionForm>
      </Card>
      <Card title="Services">
        {board.services.map((s) => (
          <p key={s.id} style={{ margin: "0 0 4px", fontSize: 14 }}>
            {s.name} · {s.minutes} min · {dollars(s.priceCents)}
          </p>
        ))}
        <ActionForm action={addService.bind(null, tenant)} submit="Add service">
          <input
            aria-label="Service name"
            name="name"
            placeholder="Service name"
            required
            style={input}
          />
          <input
            aria-label="Minutes"
            name="minutes"
            type="number"
            min={5}
            max={480}
            placeholder="Minutes"
            required
            style={input}
          />
          <input
            aria-label="Price"
            name="price"
            placeholder="Price in dollars"
            required
            style={input}
          />
        </ActionForm>
      </Card>
      <Card title="Stylists">
        <ActionForm action={addStylist.bind(null, tenant)} submit="Add stylist">
          <input
            aria-label="Stylist name"
            name="name"
            placeholder="Stylist name"
            required
            style={input}
          />
          <select aria-label="Arrangement" name="model" style={input}>
            <option value="employee">Employee</option>
            <option value="chair_rental">Chair renter</option>
          </select>
          <input
            aria-label="Chair rent"
            name="rent"
            placeholder="Chair rent in dollars (renters only)"
            style={input}
          />
          <div style={{ fontSize: 14 }}>
            {board.services.map((s) => (
              <label key={s.id} style={{ marginRight: 12 }}>
                <input type="checkbox" name="service" value={s.id} /> {s.name}
              </label>
            ))}
          </div>
        </ActionForm>
      </Card>
      {board.stylists.map((st) => (
        <Card
          key={st.id}
          title={`${st.name}: weekly hours`}
          sub={
            st.hours.length === 0
              ? "No hours yet, so no times can be booked."
              : st.hours.map((h) => `${DAYS[h.weekday]} ${h.start}-${h.end}`).join(", ")
          }
        >
          <ActionForm action={setHours.bind(null, tenant)} submit="Save hours">
            <input type="hidden" name="stylist" value={st.id} />
            <div style={{ fontSize: 14 }}>
              {DAYS.map((d, i) => (
                <label key={d} style={{ marginRight: 10 }}>
                  <input
                    type="checkbox"
                    name="day"
                    value={i}
                    defaultChecked={st.hours.some((h) => h.weekday === i)}
                  />{" "}
                  {d}
                </label>
              ))}
            </div>
            <input
              aria-label="Start"
              name="start"
              type="time"
              defaultValue={st.hours[0]?.start ?? "09:00"}
              style={input}
            />
            <input
              aria-label="End"
              name="end"
              type="time"
              defaultValue={st.hours[0]?.end ?? "17:00"}
              style={input}
            />
          </ActionForm>
        </Card>
      ))}
      <Card
        title="Invite staff"
        sub="Makes a one-time link for you to hand over. No email or text is sent."
      >
        {inviteProblem !== null ? (
          <Empty>{inviteProblem}</Empty>
        ) : (
          <>
            <InviteForm invite={inviteStaff.bind(null, tenant)} />
            {invitations.map((i) => (
              <div
                key={i.id}
                data-invitation={i.email}
                style={{ borderTop: "1px solid #21262d", padding: "10px 0" }}
              >
                <p style={{ margin: "0 0 8px", fontSize: 14 }}>
                  {i.email}:{" "}
                  {i.expired
                    ? "expired"
                    : `waiting, expires ${i.expiresAt.slice(0, 10)}`}
                </p>
                <ActionForm
                  action={withdrawInvitation.bind(null, tenant)}
                  submit="Withdraw"
                >
                  <input type="hidden" name="invitation" value={i.id} />
                </ActionForm>
              </div>
            ))}
          </>
        )}
      </Card>
      <Card
        title="Staff logins"
        sub="A stylist sees their own appointments only after their login is linked."
      >
        {loginProblem !== null ? (
          <Empty>{loginProblem}</Empty>
        ) : board.stylists.length === 0 ? (
          <Empty>Add a stylist first.</Empty>
        ) : (
          board.stylists.map((st) => {
            const linked = logins.find((l) => l.stylistId === st.id);
            return (
              <div
                key={st.id}
                data-login={st.name}
                style={{ borderTop: "1px solid #21262d", padding: "10px 0" }}
              >
                <p style={{ margin: "0 0 8px", fontSize: 14 }}>
                  {st.name}:{" "}
                  {linked === undefined
                    ? "no login linked"
                    : `${linked.email ?? "a login with no email"}${
                        linked.eligible ? "" : " (no longer active staff)"
                      }`}
                </p>
                {linked === undefined && free.length === 0 ? (
                  <Empty>No unlinked staff login. Invite them above first.</Empty>
                ) : (
                  <ActionForm
                    action={(linked === undefined ? linkLogin : unlinkLogin).bind(
                      null,
                      tenant,
                    )}
                    submit={linked === undefined ? "Link login" : "Unlink login"}
                  >
                    <input type="hidden" name="stylist" value={st.id} />
                    {linked === undefined && (
                      <select
                        aria-label={`Staff login for ${st.name}`}
                        name="membership"
                        style={input}
                      >
                        <option value="">Choose a staff login</option>
                        {free.map((l) => (
                          <option key={l.membershipId} value={l.membershipId}>
                            {l.email ?? l.membershipId}
                          </option>
                        ))}
                      </select>
                    )}
                  </ActionForm>
                )}
              </div>
            );
          })
        )}
      </Card>
    </SalonShell>
  );
}
