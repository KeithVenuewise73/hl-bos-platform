import { PRODUCT_COMPOSITIONS } from "@hl-bos/catalog";

import { audit } from "./engine.ts";
import { assertNoSecrets } from "./safety.ts";
import type {
  AceState,
  Actor,
  Ctx,
  KnowledgeItem,
  Reference,
  Visibility,
} from "./types.ts";

const RANK: Record<Visibility, number> = { public: 0, internal: 1, restricted: 2 };

/** A new id creates an item; an existing one gets a new version and keeps the old text. */
export function putKnowledge(
  s: AceState,
  actor: Actor,
  item: Pick<
    KnowledgeItem,
    "id" | "category" | "title" | "body" | "sources" | "visibility"
  >,
  c: Ctx,
): KnowledgeItem {
  if (actor.kind === "agent")
    throw new Error("AI roles cannot change company knowledge.");
  assertNoSecrets(`${item.title}\n${item.body}`);
  if (!item.sources.length) throw new Error("Company knowledge needs a source.");
  const at = c.now().toISOString();
  const old = s.knowledge.find((k) => k.id === item.id);
  if (
    old &&
    old.title === item.title &&
    old.body === item.body &&
    old.visibility === item.visibility
  )
    return old;
  const next: KnowledgeItem = {
    ...item,
    version: (old?.version ?? 0) + 1,
    updatedAt: at,
    history: old
      ? [
          ...old.history,
          {
            version: old.version,
            title: old.title,
            body: old.body,
            updatedAt: old.updatedAt,
          },
        ]
      : [],
  };
  if (old) s.knowledge[s.knowledge.indexOf(old)] = next;
  else s.knowledge.push(next);
  audit(s, c, actor, "knowledge.put", item.id, `version ${next.version}`);
  return next;
}

/** Items readable at this clearance. Anything leaving the machine asks for "public" only. */
export const knowledgeFor = (s: AceState, clearance: Visibility): KnowledgeItem[] =>
  s.knowledge.filter((k) => RANK[k.visibility] <= RANK[clearance]);

/** The product catalogue is read from the Enterprise Catalog each time, never copied into ACE. */
export const catalogProducts = (): {
  key: string;
  name: string;
  readiness: string;
  source: Reference;
}[] =>
  PRODUCT_COMPOSITIONS.map((p) => ({
    key: p.productKey,
    name: p.name,
    readiness: p.commercial.commercialAvailability,
    source: {
      title: "Enterprise Catalog",
      uri: "packages/catalog/src/compositions.ts",
    },
  }));
