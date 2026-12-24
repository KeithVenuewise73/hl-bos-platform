/**
 * The Software Factory worker.
 *
 * It takes a job the CEO's approval created and does real work: writes the specification, writes source files into a
 * repository on a branch, runs their tests in a child process, checks them and commits. Every step is saved, so an
 * interrupted run resumes where it stopped. A job with requirements the assembler cannot meet ends as
 * "needs development" and is never called complete.
 */
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import { assembleFiles } from "./assemble";
import { currentProspectus } from "./decision";
import { validateSpec, type BuildSpec } from "./spec";
import {
  record,
  type FactoryJob,
  type LifecycleRepository,
  type StepName,
} from "./state";
import { prospectusHash, type Prospectus } from "./prospectus";

const run = promisify(execFile);

export const STEPS: StepName[] = [
  "specification",
  "reconciliation",
  "scaffold",
  "assemble",
  "unit_tests",
  "integration_tests",
  "security",
  "acceptance",
  "artifacts",
  "documentation",
  "report",
];

export const MAX_ATTEMPTS = 3;
const LEASE_MS = 10 * 60_000;

export interface FactoryOptions {
  /** Where product repositories are created. */
  workspaceRoot: string;
  now?: () => Date;
  /** Test seam: throws to simulate an interrupted run. */
  beforeStep?: (step: StepName) => void;
}

const git = (cwd: string, ...args: string[]) =>
  run(
    "git",
    [
      "-c",
      "user.name=HLG Factory",
      "-c",
      "user.email=factory@invalid",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd },
  );

async function nodeTest(cwd: string, files: string[]): Promise<string> {
  if (!files.length) throw new Error("There are no tests to run.");
  try {
    const { stdout } = await run(
      process.execPath,
      ["--test", "--test-reporter=tap", ...files],
      {
        cwd,
        timeout: 120_000,
        // A minimal environment: generated code never sees the console's secrets.
        // eslint-disable-next-line no-restricted-properties -- PATH for the child process, not configuration
        env: { PATH: process.env["PATH"] ?? "", NODE_ENV: "test" },
      },
    );
    const pass = Number(/^# pass (\d+)/m.exec(stdout)?.[1] ?? 0);
    const fail = Number(/^# fail (\d+)/m.exec(stdout)?.[1] ?? 0);
    if (!pass || fail) throw new Error(`${pass} passed, ${fail} failed.`);
    return `${pass} tests passed, 0 failed.`;
  } catch (e) {
    const out = (e as { stdout?: string }).stdout;
    throw new Error(out ? `Tests failed:\n${out.slice(-1500)}` : (e as Error).message, {
      cause: e,
    });
  }
}

async function walk(dir: string, rel = ""): Promise<string[]> {
  const out: string[] = [];
  for (const d of await readdir(path.join(dir, rel), { withFileTypes: true })) {
    if (d.name === ".git") continue;
    const p = path.join(rel, d.name);
    if (d.isDirectory()) out.push(...(await walk(dir, p)));
    else out.push(p);
  }
  return out;
}

const FORBIDDEN: [RegExp, string][] = [
  [/\beval\s*\(|new Function\s*\(/, "runs text as code"],
  [/child_process/, "starts other programs"],
  [
    /(sk_live_|sk-ant-|ghp_|service_role|-----BEGIN [A-Z ]*PRIVATE KEY)/,
    "contains something that looks like a secret",
  ],
];

export async function securityScan(dir: string): Promise<string> {
  const files = await walk(dir);
  const problems: string[] = [];
  for (const f of files) {
    const text = await readFile(path.join(dir, f), "utf8");
    for (const [re, why] of FORBIDDEN) if (re.test(text)) problems.push(`${f} ${why}.`);
  }
  const pkg = JSON.parse(
    await readFile(path.join(dir, "package.json"), "utf8"),
  ) as Record<string, unknown>;
  if (pkg["dependencies"])
    problems.push("The product added outside dependencies, which need review.");
  if (problems.length) throw new Error(problems.join(" "));
  return `${files.length} files scanned: no secrets, no code execution, no outside dependencies.`;
}

const docs = (p: Prospectus, spec: BuildSpec) => ({
  "README.md": `# ${spec.title}\n\n${p.concept}\n\n## Run\n\nSet APP_TOKENS to a JSON object of customer id to secret, then \`npm start\`.\n\n## API\n\n${spec.entities.map((e) => `- \`/api/${e.name}\` (GET, POST) and \`/api/${e.name}/:id\` (GET, PATCH, DELETE): ${e.fields.map((f) => `${f.name}:${f.type}${f.required ? "*" : ""}`).join(", ")}`).join("\n")}\n`,
  "OPERATIONS.md": `# Operating ${spec.title}\n\n- Health check: \`GET /health\`.\n- Data lives in DATA_FILE. Back it up; the container default is temporary and must be changed before real use.\n- Rotate a customer's secret by changing APP_TOKENS and restarting.\n- Put it behind HTTPS. It does not terminate TLS itself.\n- Not yet built for more than one running copy.\n`,
});

/** Runs one job forward. Returns the job as it stands. */
export async function processJob(
  repo: LifecycleRepository,
  jobId: string,
  opts: FactoryOptions,
): Promise<FactoryJob> {
  const now = opts.now ?? (() => new Date());
  let state = await repo.load();
  const find = () => {
    const j = state.jobs.find((x) => x.id === jobId);
    if (!j) throw new Error("That Factory job does not exist.");
    return j;
  };
  let job = find();
  if (!["queued", "running"].includes(job.status)) return job;
  if (job.leaseUntil && Date.parse(job.leaseUntil) > now().getTime()) return job;

  // Authorization is re-checked here: a job alone is not enough.
  const decision = state.decisions.find((d) => d.id === job.decisionId);
  const prospectus =
    state.prospectuses.find(
      (p) => p.key === job.opportunityKey && p.hash === job.prospectusHash,
    ) ?? currentProspectus(state, job.opportunityKey);
  const save = async (change: (j: FactoryJob) => void) => {
    state = await repo.load();
    job = find();
    change(job);
    job.updatedAt = now().toISOString();
    await repo.save(state);
  };
  if (
    decision?.decision !== "approve" ||
    !prospectus ||
    prospectus.hash !== decision.prospectusHash ||
    prospectusHash(prospectus) !== decision.prospectusHash
  ) {
    await save((j) => {
      j.status = "failed";
      j.issues = ["No matching CEO approval exists for this job."];
    });
    return job;
  }

  const spec = prospectus.def.buildSpec ?? {
    slug: prospectus.key,
    title: prospectus.name.replace(/[^A-Za-z0-9 ()'&.-]/g, " ").slice(0, 80),
    entities: [],
    custom: prospectus.def.requiredFeatures,
  };
  const dir = path.join(opts.workspaceRoot, spec.slug);
  const branch = `factory/${spec.slug}`;
  const attempt = job.attempts + 1;
  await save((j) => {
    j.status = "running";
    j.attempts = attempt;
    j.leaseUntil = new Date(now().getTime() + LEASE_MS).toISOString();
  });

  const built = new Set(spec.entities.flatMap((e) => e.features));
  const unbuilt = [
    ...spec.custom,
    ...prospectus.def.requiredFeatures.filter(
      (f) => !built.has(f) && !spec.custom.includes(f),
    ),
  ];

  const write = async (files: Record<string, string>) => {
    for (const [name, text] of Object.entries(files)) {
      const file = path.join(dir, name);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, text, "utf8");
    }
  };

  const actions: Record<StepName, () => Promise<string>> = {
    specification: async () => {
      const errors = validateSpec(spec);
      if (errors.length) throw new Error(errors.join(" "));
      await write({
        "spec/implementation-spec.json": JSON.stringify(
          { ...spec, prospectus: prospectus.hash },
          null,
          2,
        ),
      });
      return `${spec.entities.length} record types specified; ${unbuilt.length} requirements need a developer.`;
    },
    reconciliation: async () => {
      await write({
        "spec/reconciliation.json": JSON.stringify(prospectus.reconciliation, null, 2),
      });
      const r = prospectus.reconciliation;
      return `${r.reusable} reusable, ${r.partial} partial, ${r.missing} missing, ${r.external} external.`;
    },
    scaffold: async () => {
      await mkdir(dir, { recursive: true });
      await git(dir, "init", "-q");
      await git(dir, "checkout", "-q", "-B", branch);
      return `Repository ready on branch ${branch}.`;
    },
    assemble: async () => {
      if (!spec.entities.length) return "Nothing here can be assembled automatically.";
      const files = assembleFiles(spec);
      await write(files);
      return `${Object.keys(files).length} files written.`;
    },
    unit_tests: async () =>
      nodeTest(
        dir,
        spec.entities.map((e) => `test/unit-${e.name}.test.mjs`),
      ),
    integration_tests: async () => nodeTest(dir, ["test/integration.test.mjs"]),
    security: async () => securityScan(dir),
    acceptance: () =>
      Promise.resolve(
        unbuilt.length
          ? `NOT MET: ${unbuilt.join(", ")} not built.`
          : `All ${prospectus.def.requiredFeatures.length} required features are delivered and tested.`,
      ),
    artifacts: async () => {
      await write({
        "deploy/config.json": JSON.stringify(
          {
            runtime: "node22",
            start: "node src/server.mjs",
            port: 8080,
            health: "/health",
            requiredSettings: ["APP_TOKENS", "DATA_FILE"],
            deployed: false,
          },
          null,
          2,
        ),
      });
      return "Container file and deployment settings written. Nothing was deployed.";
    },
    documentation: async () => {
      await write(docs(prospectus, spec));
      return "Product and operating notes written.";
    },
    report: async () => {
      await write({
        "spec/build-report.json": JSON.stringify(
          {
            attempts: attempt,
            unbuilt,
            estimatedCostUsd: prospectus.developmentCostUsd,
            actualCost: "No paid service or AI call was used by the assembler.",
            steps: find().steps,
          },
          null,
          2,
        ),
      });
      await git(dir, "add", "-A");
      await git(
        dir,
        "commit",
        "-q",
        "--allow-empty",
        "-m",
        `Factory build for ${spec.title}`,
      );
      const { stdout } = await git(dir, "rev-parse", "HEAD");
      await save((j) => {
        j.commit = stdout.trim();
      });
      return `Committed ${stdout.trim().slice(0, 8)}.`;
    },
  };

  const testless = !spec.entities.length;
  const needsFiles: StepName[] = ["unit_tests", "integration_tests", "security"];
  for (const step of STEPS) {
    if (job.steps.some((s) => s.step === step && s.status === "passed")) continue;
    if (testless && needsFiles.includes(step)) continue;
    try {
      opts.beforeStep?.(step);
      const detail = await actions[step]();
      await save((j) => {
        j.steps.push({
          step,
          status: "passed",
          at: now().toISOString(),
          attempt,
          detail,
        });
        j.workspace = dir;
        j.branch = branch;
      });
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e);
      state = await repo.load();
      record(
        state,
        now(),
        "factory",
        "step_failed",
        jobId,
        `${step}: ${detail}`.slice(0, 500),
      );
      await repo.save(state);
      await save((j) => {
        j.steps.push({
          step,
          status: "failed",
          at: now().toISOString(),
          attempt,
          detail,
        });
        j.status = attempt >= MAX_ATTEMPTS ? "failed" : "queued";
        j.issues = [detail];
        delete j.leaseUntil;
      });
      return job;
    }
  }

  await save((j) => {
    j.status = unbuilt.length ? "needs_development" : "ready_for_release";
    j.issues = unbuilt.length
      ? [`Not built, needs a developer: ${unbuilt.join(", ")}.`]
      : [];
    delete j.leaseUntil;
  });
  state = await repo.load();
  record(state, now(), "factory", `job_${find().status}`, jobId);
  await repo.save(state);
  return find();
}
