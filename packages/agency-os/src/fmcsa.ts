import type { ProspectRow } from "./import.ts";

/** FMCSA Company Census File on data.transportation.gov (public, no key needed; an app token lifts rate limits). */
export const FMCSA_DATASET = "https://data.transportation.gov/resource/az4n-8mr2.json";

export interface FmcsaQuery {
  state: string;
  minPowerUnits: number;
  maxPowerUnits: number;
  limit: number;
  offset?: number;
}

const STATE = /^[A-Z]{2}$/;

/** The SoQL query: active freight carriers in one state, in a fleet-size band, with a public email. */
export function fmcsaUrl(q: FmcsaQuery): string {
  if (!STATE.test(q.state))
    throw new Error("State must be a two-letter code such as NY.");
  const n = (v: number) => {
    if (!Number.isInteger(v) || v < 0)
      throw new Error("Fleet size limits must be whole numbers.");
    return v;
  };
  const where = [
    `phy_state='${q.state}'`,
    "status_code='A'",
    "email_address IS NOT NULL",
    `power_units::number>=${n(q.minPowerUnits)}`,
    `power_units::number<=${n(q.maxPowerUnits)}`,
    // Passenger carriers (buses, school buses) are not HSCS freight buyers.
    "crgo_passengers IS NULL",
  ].join(" AND ");
  const p = new URLSearchParams({
    $where: where,
    $order: "dot_number",
    $limit: String(Math.min(Math.max(q.limit, 1), 1000)),
    $offset: String(q.offset ?? 0),
  });
  return `${FMCSA_DATASET}?${p.toString()}`;
}

type Raw = Record<string, string | undefined>;

const titleCase = (s: string) =>
  s.toLowerCase().replace(/\b[a-z]/g, (m) => m.toUpperCase());

/** One census record to a prospect row. Everything it yields is public-record, and imports as inferred. */
export function mapFmcsa(r: Raw, today: string): ProspectRow | null {
  const name = r["legal_name"]?.trim();
  const dot = r["dot_number"]?.replace(/\D/g, "");
  if (!name || !dot) return null;
  const src = `${FMCSA_DATASET}?dot_number=${dot}`;
  const base = { kind: "inferred" as const, sourceUrl: src, sourceDate: today };
  const pu = Number(r["power_units"]);
  const email = r["email_address"]?.trim().toLowerCase();
  const officer = r["company_officer_1"]?.trim();
  const classdef = r["classdef"]?.trim();
  const row: ProspectRow = {
    legalName: name,
    identifiers: [{ kind: "dot_number", value: dot }],
    facts: [],
  };
  if (r["phy_city"]) row.city = titleCase(r["phy_city"]);
  if (r["phy_state"]) row.region = r["phy_state"].toUpperCase();
  if (Number.isFinite(pu))
    row.facts.push({
      ...base,
      area: "fleet",
      statement: `FMCSA census: ${pu} power units`,
      data: { powerUnits: pu },
    });
  row.facts.push({
    ...base,
    area: "vertical",
    statement: `FMCSA census: freight carrier${classdef ? ` (${classdef.toLowerCase()})` : ""}`,
    data: { vertical: "transportation", classdef: classdef ?? "" },
  });
  if (email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    row.contact = {
      ...(officer
        ? { fullName: titleCase(officer), roleTitle: "Company officer (FMCSA filing)" }
        : {}),
      email,
      source: "FMCSA census filing",
    };
  }
  return row;
}

export interface FetchOptions {
  fetchFn?: typeof fetch;
  appToken?: string;
  /** Pages of at most 1000 rows; the loop stops at maxRows. */
  maxRows: number;
  sleep?: (ms: number) => Promise<void>;
}

/** Pull a state's carriers page by page, backing off when the service says to slow down. */
export async function loadFmcsa(
  q: Omit<FmcsaQuery, "limit" | "offset">,
  o: FetchOptions,
  today: string,
): Promise<{ rows: ProspectRow[]; unreadable: number }> {
  const f = o.fetchFn ?? fetch;
  const sleep =
    o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const rows: ProspectRow[] = [];
  let unreadable = 0;
  let offset = 0;
  while (rows.length < o.maxRows) {
    const limit = Math.min(1000, o.maxRows - rows.length);
    let res: Response | undefined;
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await f(fmcsaUrl({ ...q, limit, offset }), {
        headers: o.appToken ? { "X-App-Token": o.appToken } : {},
      });
      if (res.status !== 429) break;
      await sleep(2000 * 2 ** attempt);
    }
    if (!res || !res.ok)
      throw new Error(
        res?.status === 429
          ? "The FMCSA service is rate limiting this request. Try again in a few minutes, or add a free app token."
          : `The FMCSA service answered with an error (${res?.status ?? "no response"}).`,
      );
    const page = (await res.json()) as Raw[];
    for (const rec of page) {
      const m = mapFmcsa(rec, today);
      if (m) rows.push(m);
      else unreadable++;
    }
    if (page.length < limit) break;
    offset += page.length;
  }
  return { rows, unreadable };
}
