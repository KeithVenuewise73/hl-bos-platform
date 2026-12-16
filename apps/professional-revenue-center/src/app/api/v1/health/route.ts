export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({
    status: "ok",
    service: "professional-revenue-center",
    persistence: "not_built",
  });
}
