import "server-only";

import { AnthropicProvider, type AiProvider, type PageIo } from "@hl-bos/agency-os";
import { robotsAllows } from "@hl-bos/presence-scanner";
import { createNodeEgress } from "@hl-bos/presence-scanner/node";

import { readEnvFile } from "./secrets";

/** Server-side wiring only. The AI key is read here and never leaves the server, never reaches a page or a log. */
export async function aiProvider(): Promise<AiProvider | undefined> {
  const key = (await readEnvFile())["ANTHROPIC_API_KEY"];
  return key ? new AnthropicProvider(key) : undefined;
}

export const ingestToken = async (): Promise<string | undefined> =>
  (await readEnvFile())["AGENCY_INGEST_TOKEN"] || undefined;

/** A page fetcher that refuses private addresses (checked at connect time) and obeys the site's robots.txt. */
export function pageIo(): PageIo {
  const egress = createNodeEgress();
  return {
    fetchPage: async (url) => {
      const u = new URL(url);
      const robots = await egress.fetchRobots(u.origin);
      if (
        robots &&
        robots.status >= 200 &&
        robots.status < 300 &&
        !robotsAllows(robots.body, u.pathname).allowed
      )
        throw new Error("the site's robots.txt asks automated visitors to stay out");
      const r = await egress.fetchPage(url);
      return { status: r.status, finalUrl: r.finalUrl, body: r.body };
    },
  };
}
