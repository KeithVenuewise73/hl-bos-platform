import { recruitQueueCsv } from "@hl-bos/agency-os";

import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

/** Download the recruitment research queue. Employers only; formulas are neutralised. */
export async function GET(): Promise<Response> {
  const s = await new FileAgencyRepository().load();
  return new Response(recruitQueueCsv(s), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="recruitment-queue.csv"',
    },
  });
}
