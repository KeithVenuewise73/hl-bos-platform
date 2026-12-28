import { asUser } from "@/lib/db.ts";
import { getViewer } from "@/lib/session.ts";

export const dynamic = "force-dynamic";

/** The signed-in user's own résumé. There is no id or workspace to choose. */
export async function GET(req: Request) {
  const v = await getViewer();
  if (!v) return new Response("Sign in first.", { status: 401 });
  let row: { filename: string; content: Buffer } | undefined;
  try {
    row = await asUser(
      v.userId,
      async (c) =>
        (
          await c.query(
            "select filename, content from prc.resumes where workspace_id=$1 and content is not null",
            [v.workspaceId],
          )
        ).rows[0],
    );
  } catch (e) {
    if ((e as { code?: string }).code !== "42P01") throw e;
  }
  if (!row) return new Response("No résumé on file.", { status: 404 });
  const how = new URL(req.url).searchParams.has("download") ? "attachment" : "inline";
  return new Response(new Uint8Array(row.content), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${how}; filename="${row.filename.replace(/[^ -~]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
