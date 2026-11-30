import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { jobView } from "@/lib/discovery-job";
import { publicSignInStatus } from "@/lib/github-token-file";

export const dynamic = "force-dynamic";

export async function GET() {
  const viewer = await getViewer();
  if (!viewer.authenticated || viewer.role === null)
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  return NextResponse.json({
    ok: true,
    github: jobView("github"),
    npm: jobView("npm"),
    // Whether a key is saved, and whose. The key itself is never sent to the page.
    githubSignIn: publicSignInStatus(),
  });
}
