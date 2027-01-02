import { openSalon } from "@/lib/salon-page";
import { call, isDate, isId, salonTime, type Board, type Day } from "@/lib/salon";
import { button, Card, Empty, input } from "@/components/ui";
import { Appointment, BookForm } from "@/components/SalonScreens";
import { SalonShell } from "@/components/SalonShell";

export const dynamic = "force-dynamic";

export default async function SalonBook({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ date?: string; service?: string; stylist?: string }>;
}) {
  const { tenant } = await params;
  const q = await searchParams;
  const open = await openSalon(tenant);
  if (!open.ok) {
    return (
      <SalonShell title="Appointment book">
        <Card title="Not available">
          <Empty>{open.reason}</Empty>
        </Card>
      </SalonShell>
    );
  }
  const { salon, client } = open;
  const setup = salon.can.setup && (
    <p>
      <a href={`/salon/${tenant}/setup`} style={{ color: "#58a6ff" }}>
        Services, stylists and hours
      </a>
    </p>
  );
  if (!salon.booking) {
    return (
      <SalonShell title={salon.name}>
        <Card title="The appointment book is not switched on">
          <Empty>This salon does not have the booking module.</Empty>
        </Card>
        {setup}
      </SalonShell>
    );
  }

  let board: Board, day: Day;
  let slots: string[] | null = null;
  let slotProblem: string | null = null;
  try {
    [board, day] = await Promise.all([
      call<Board>(client, "salon_board", { p_tenant: tenant }),
      call<Day>(client, "salon_day", {
        p_tenant: tenant,
        p_date: q.date !== undefined && isDate(q.date) ? q.date : null,
      }),
    ]);
  } catch (e) {
    // An empty book and a failed read look identical, and they are not.
    return (
      <SalonShell title={salon.name}>
        <Card title="Could not read the book">
          <Empty>{(e as Error).message}</Empty>
        </Card>
      </SalonShell>
    );
  }
  const service = q.service ?? "";
  const stylist = q.stylist ?? "";
  if (isId(service) && isId(stylist)) {
    try {
      slots = await call<string[]>(client, "salon_slots", {
        p_tenant: tenant,
        p_service: service,
        p_stylist: stylist,
        p_date: day.date,
      });
    } catch (e) {
      slotProblem = (e as Error).message;
    }
  }

  return (
    <SalonShell title={salon.name}>
      <Card title={day.date} sub={`Times are ${salon.timezone} local time.`}>
        {day.appointments.length === 0 ? (
          <Empty>Nothing in the book that you can see on this day.</Empty>
        ) : (
          day.appointments.map((a) => (
            <Appointment
              key={a.id}
              tenantId={tenant}
              date={day.date}
              appointment={a}
              stylists={board.stylists}
            />
          ))
        )}
      </Card>
      {salon.can.book && (
        <Card
          title="Book"
          sub={
            salon.notices
              ? "Notices are recorded but not sent: no message provider is connected."
              : "No message is sent to the customer."
          }
        >
          <form method="get" style={{ display: "grid", gap: 8 }}>
            <input
              aria-label="Day"
              type="date"
              name="date"
              defaultValue={day.date}
              style={input}
            />
            <select
              aria-label="Service"
              name="service"
              defaultValue={service}
              style={input}
            >
              <option value="">Choose a service</option>
              {board.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.minutes} min)
                </option>
              ))}
            </select>
            <select
              aria-label="Stylist"
              name="stylist"
              defaultValue={stylist}
              style={input}
            >
              <option value="">Choose a stylist</option>
              {board.stylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button style={{ ...button(true), justifySelf: "start" }}>
              Show free times
            </button>
          </form>
          {slotProblem !== null && <Empty>{slotProblem}</Empty>}
          {slots !== null && slots.length === 0 && (
            <Empty>No free time for that stylist on this day.</Empty>
          )}
          {slots !== null && slots.length > 0 && (
            <BookForm
              tenantId={tenant}
              serviceId={service}
              stylistId={stylist}
              slots={slots.map((s) => ({
                startsAt: s,
                label: salonTime(s, salon.timezone),
              }))}
            />
          )}
        </Card>
      )}
      {setup}
    </SalonShell>
  );
}
