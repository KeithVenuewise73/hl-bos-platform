/**
 * Compare what an opportunity needs with what HLG actually has.
 *
 * A capability counts only as far as the code on disk supports it: the caller passes `exists`, and a capability whose
 * files are gone is reported as missing whatever the registry says.
 */
export type CapabilityStatus =
  "operational" | "built_undeployed" | "partial" | "external" | "missing";

export interface Capability {
  key: string;
  name: string;
  /** Feature-vocabulary keys this capability satisfies. */
  features: string[];
  status: CapabilityStatus;
  /** Repository paths that prove it. */
  paths: string[];
  note: string;
}

export interface GapLine {
  feature: string;
  status: CapabilityStatus;
  capability: string | null;
  paths: string[];
  action: "reuse" | "integrate" | "correct" | "develop" | "license";
  note: string;
}

export interface Reconciliation {
  lines: GapLine[];
  reusable: number;
  partial: number;
  missing: number;
  external: number;
}

const RANK: Record<CapabilityStatus, number> = {
  operational: 4,
  built_undeployed: 3,
  partial: 2,
  external: 1,
  missing: 0,
};

const ACTION: Record<CapabilityStatus, GapLine["action"]> = {
  operational: "reuse",
  built_undeployed: "integrate",
  partial: "correct",
  external: "license",
  missing: "develop",
};

export function verifyCapabilities(
  capabilities: Capability[],
  exists: (path: string) => boolean,
): Capability[] {
  return capabilities.map((k) => {
    if (k.status === "external" || k.status === "missing") return k;
    const gone = k.paths.filter((p) => !exists(p));
    return !k.paths.length || gone.length
      ? {
          ...k,
          status: "missing",
          note: `Registered, but not found in the code: ${gone.join(", ") || "no path given"}.`,
        }
      : k;
  });
}

export function reconcile(
  requiredFeatures: string[],
  capabilities: Capability[],
): Reconciliation {
  const lines = requiredFeatures.map((feature): GapLine => {
    const best = capabilities
      .filter((k) => k.features.includes(feature))
      .sort((a, b) => RANK[b.status] - RANK[a.status])[0];
    const status = best?.status ?? "missing";
    return {
      feature,
      status,
      capability: best?.name ?? null,
      paths: best?.paths ?? [],
      action: ACTION[status],
      note: best?.note ?? "Nothing HLG owns provides this.",
    };
  });
  const count = (...s: CapabilityStatus[]) =>
    lines.filter((l) => s.includes(l.status)).length;
  return {
    lines,
    reusable: count("operational", "built_undeployed"),
    partial: count("partial"),
    missing: count("missing"),
    external: count("external"),
  };
}
