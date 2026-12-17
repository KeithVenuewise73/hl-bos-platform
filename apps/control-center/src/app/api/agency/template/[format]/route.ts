import { discoveryTemplateCsv, discoveryTemplateJson } from "@hl-bos/agency-os";

export const dynamic = "force-dynamic";

/** Downloadable import templates. Fictional records only; nothing is read from or written to the working file. */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ format: string }> },
): Promise<Response> {
  const { format } = await ctx.params;
  if (format !== "csv" && format !== "json")
    return Response.json({ ok: false, message: "Use csv or json." }, { status: 404 });
  const csv = format === "csv";
  return new Response(csv ? discoveryTemplateCsv() : discoveryTemplateJson(), {
    headers: {
      "content-type": csv
        ? "text/csv; charset=utf-8"
        : "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="hlg-discovery-template.${format}"`,
    },
  });
}
