import { emptyLifecycle, type LifecycleRepository, type LifecycleState } from "./state";

/** The part of a database client the repository needs: call a function in the `vstudio` schema. Matches supabase-js `schema("vstudio").rpc`. */
export type LifecycleRpc = (
  fn: "load_lifecycle_state" | "save_lifecycle_state" | "restore_lifecycle_state",
  args: Record<string, unknown>,
) => Promise<{ data: unknown; error: { code?: string; message: string } | null }>;

/** Someone else saved after this copy was loaded. Nothing was written. */
export class LifecycleConflictError extends Error {
  constructor() {
    super(
      "Someone else saved changes after you opened this. Nothing was overwritten. Reload and try again.",
    );
    this.name = "LifecycleConflictError";
  }
}

/** The signed-in person is not allowed to do this. Nothing was written. */
export class LifecycleAccessError extends Error {
  constructor(what: "read" | "save" | "decide") {
    super(
      what === "decide"
        ? "Only the CEO can record a decision. Nothing was saved."
        : `You do not have permission to ${what} product lifecycle data.`,
    );
    this.name = "LifecycleAccessError";
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Stores the product lifecycle in the database (migration 0070), one document per tenant.
 *
 * It tracks the version it loaded and sends it back on save, so a save that raced another one is refused rather than
 * silently overwriting it. Who may save, and who may record a decision, is decided by the database from the signed-in
 * user, never by this class. Create a fresh one per request.
 */
export class DatabaseLifecycleRepository implements LifecycleRepository {
  private version: number | null = null;

  constructor(
    private readonly tenantId: string,
    private readonly rpc: LifecycleRpc,
  ) {}

  async load(): Promise<LifecycleState> {
    const { data, error } = await this.rpc("load_lifecycle_state", {
      p_tenant: this.tenantId,
    });
    if (error) throw this.translate(error, "read");
    if (!isRecord(data) || typeof data["version"] !== "number") {
      throw new Error(
        "The database returned an unexpected answer when loading product lifecycle data.",
      );
    }
    this.version = data["version"];
    if (data["state"] === null) return emptyLifecycle();
    if (!isRecord(data["state"])) {
      throw new Error(
        "The saved product lifecycle data is not in the expected shape. It was not changed.",
      );
    }
    return { ...emptyLifecycle(), ...(data["state"] as Partial<LifecycleState>) };
  }

  async save(state: LifecycleState): Promise<void> {
    if (this.version === null) {
      throw new Error("Product lifecycle data must be loaded before it is saved.");
    }
    const { data, error } = await this.rpc("save_lifecycle_state", {
      p_tenant: this.tenantId,
      p_expected_version: this.version,
      p_state: state,
    });
    if (error) throw this.translate(error, "save");
    if (typeof data !== "number") {
      throw new Error(
        "The database returned an unexpected answer when saving product lifecycle data.",
      );
    }
    this.version = data;
  }

  private translate(
    e: { code?: string; message: string },
    what: "read" | "save",
  ): Error {
    if (e.code === "40001") return new LifecycleConflictError();
    if (e.code === "42501") {
      return new LifecycleAccessError(
        e.message.includes("vstudio.decision.create") ? "decide" : what,
      );
    }
    return new Error(
      `Product lifecycle data could not be ${what === "read" ? "loaded" : "saved"}: ${e.message}`,
    );
  }
}
