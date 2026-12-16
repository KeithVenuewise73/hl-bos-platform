import type { ReactNode } from "react";
import { requireViewer } from "@/lib/session.ts";
import { asUser } from "@/lib/db.ts";
import { Shell } from "@/components/Shell.tsx";

export const dynamic = "force-dynamic";
export default async function AppLayout({ children }: { children: ReactNode }) {
  const v = await requireViewer();
  const unread = await asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "select count(*)::int n from prc.notifications where read_at is null",
        )
      ).rows[0].n as number,
  );
  return (
    <Shell viewer={v} unread={unread}>
      {children}
    </Shell>
  );
}
