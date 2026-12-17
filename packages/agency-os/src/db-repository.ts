import { emptyState, type AgencyRepository, type AgencyState } from "./types.ts";

/** The part of a database client the repository needs: call a function in the `agency` schema. Matches supabase-js `schema("agency").rpc`. */
export type AgencyRpc = (
  fn: "load_state" | "save_state" | "restore_state",
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: { code?: string; message: string } | null }>;

/** Someone else saved after this copy was loaded. Nothing was written. */
export class StateConflictError extends Error {
  constructor() {
    super(
      "Someone else saved changes after you opened this. Nothing was overwritten. Reload and try again.",
    );
    this.name = "StateConflictError";
  }
}

/** The signed-in person is not allowed to read or save agency data. */
export class StateAccessError extends Error {
  constructor(what: "read" | "save") {
    super(`You do not have permission to ${what} agency data.`);
    this.name = "StateAccessError";
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Stores the engine's state in the database (migration 0068), one document per tenant.
 *
 * It tracks the version it loaded and sends it back on save, so a save that raced another one is refused rather than
 * silently overwriting it. Access is decided by the database from the signed-in user, never by this class. Each
 * instance is for one load-then-save cycle: create a fresh one per request.
 */
export class DatabaseAgencyRepository implements AgencyRepository {
  private version: number | null = null;

  constructor(
    private readonly tenantId: string,
    private readonly rpc: AgencyRpc,
  ) {}

  async load(): Promise<AgencyState> {
    const { data, error } = await this.rpc("load_state", { p_tenant: this.tenantId });
    if (error) throw this.translate(error, "read");
    if (!isRecord(data) || typeof data["version"] !== "number") {
      throw new Error(
        "The database returned an unexpected answer when loading agency data.",
      );
    }
    this.version = data["version"];
    if (data["state"] === null) return emptyState();
    if (!isRecord(data["state"])) {
      throw new Error(
        "The saved agency data is not in the expected shape. It was not changed.",
      );
    }
    return { ...emptyState(), ...(data["state"] as Partial<AgencyState>) };
  }

  async save(state: AgencyState): Promise<void> {
    if (this.version === null) {
      throw new Error("Agency data must be loaded before it is saved.");
    }
    const { data, error } = await this.rpc("save_state", {
      p_tenant: this.tenantId,
      p_expected_version: this.version,
      p_state: state,
    });
    if (error) throw this.translate(error, "save");
    if (typeof data !== "number") {
      throw new Error(
        "The database returned an unexpected answer when saving agency data.",
      );
    }
    this.version = data;
  }

  private translate(
    e: { code?: string; message: string },
    what: "read" | "save",
  ): Error {
    if (e.code === "40001") return new StateConflictError();
    if (e.code === "42501") return new StateAccessError(what);
    return new Error(
      `Agency data could not be ${what === "read" ? "loaded" : "saved"}: ${e.message}`,
    );
  }
}
