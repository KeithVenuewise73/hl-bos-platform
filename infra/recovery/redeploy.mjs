// Recreates the HLG applications from this public repository on a Coolify server,
// using the Coolify API (https://coolify.io/docs/api-reference).
//
//   node infra/recovery/redeploy.mjs                     dry run (default)
//   node infra/recovery/redeploy.mjs --apply             create and deploy
//   node infra/recovery/redeploy.mjs --only=hl-bti,...   limit to some apps
//
// Settings come from environment variables and are never printed. --apply needs
// RECOVERY_COOLIFY_URL and RECOVERY_COOLIFY_TOKEN, plus RECOVERY_SERVER_UUID if
// the server list has more than one entry. App variable names are in
// manifest.json. It never deletes, never changes DNS, and leaves alone any
// application it did not create.
/* global process, console, fetch, URL, AbortSignal */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const manifest = JSON.parse(
  readFileSync(new URL("./manifest.json", import.meta.url), "utf8"),
);

/** Works out what each selected app needs, without talking to anything. */
export function plan(env, only = []) {
  const unknown = only.filter((id) => !manifest.apps.some((a) => a.id === id));
  if (unknown.length) throw new Error(`Unknown app: ${unknown.join(", ")}`);
  return manifest.apps
    .filter((app) => !only.length || only.includes(app.id))
    .map((app) => {
      const vars = app.env.map((v) => {
        const value = env[v.from ?? v.name] ?? "";
        return {
          name: v.name,
          source: v.from ?? v.name,
          required: Boolean(v.required),
          value,
          tooShort: Boolean(value && v.minLength && value.length < v.minLength),
        };
      });
      const domains = app.domainFrom
        ? [env[app.domainFrom] ?? ""].filter(Boolean)
        : app.domains;
      const problems = [
        ...vars
          .filter((v) => v.required && !v.value)
          .map((v) => `${v.source} is missing`),
        ...vars.filter((v) => v.tooShort).map((v) => `${v.source} is too short`),
      ];
      if (app.domainFrom && !domains.length)
        problems.push(`${app.domainFrom} is missing`);
      const tokens = vars.filter((v) => v.name.startsWith("ACE_TOKEN_") && v.value);
      if (new Set(tokens.map((v) => v.value)).size !== tokens.length)
        problems.push("the ACE_TOKEN_ values must be different from each other");
      return { app, vars, domains, problems };
    });
}

export function describe(items) {
  const lines = ["DRY RUN - nothing is sent to Coolify."];
  for (const { app, vars, domains, problems } of items) {
    lines.push(
      "",
      `${app.id}`,
      `  source      ${manifest.repository} (${manifest.branch})`,
      `  dockerfile  ${app.dockerfile}, build context /`,
      `  port        ${app.port}`,
      `  health      ${app.healthPath ?? `disabled. ${app.healthNote}`}`,
      `  domains     ${domains.join(", ") || "(none)"}`,
    );
    if (app.volume) lines.push(`  volume      ${app.volume.mountPath}`);
    for (const v of vars)
      lines.push(
        `  env         ${v.name}: ${v.value ? "set" : "not set"}${
          v.required ? " (required)" : ""
        }`,
      );
    lines.push(problems.length ? `  BLOCKED     ${problems.join("; ")}` : "  ready");
  }
  return lines.join("\n");
}

function client(env, fetchFn) {
  const base = env.RECOVERY_COOLIFY_URL ?? "";
  const token = env.RECOVERY_COOLIFY_TOKEN ?? "";
  if (!base || !token)
    throw new Error("Set RECOVERY_COOLIFY_URL and RECOVERY_COOLIFY_TOKEN.");
  const url = new URL(base);
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname))
    throw new Error("The Coolify URL must use https (or an SSH tunnel on localhost).");
  return async (method, path, body) => {
    const res = await fetchFn(new URL(`/api/v1${path}`, url), {
      method,
      signal: AbortSignal.timeout(60_000),
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/json",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    // The response body is never shown: it can echo the values that were sent.
    if (!res.ok) throw new Error(`Coolify ${method} ${path} answered ${res.status}.`);
    return res.json();
  };
}

/** The host name alone, so http/https, case and a trailing slash cannot hide a clash. */
const host = (d) =>
  d
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/[/:].*$/, "");

export async function apply(items, env, fetchFn = fetch, log = console.log) {
  const blocked = items.filter((i) => i.problems.length);
  if (blocked.length)
    throw new Error(
      blocked.map((i) => `${i.app.id}: ${i.problems.join("; ")}`).join("\n"),
    );
  // A stray space or line break would make fetch throw an error that quotes the whole token.
  if (!/^[\x21-\x7e]+$/.test(env.RECOVERY_COOLIFY_TOKEN ?? ""))
    throw new Error(
      "RECOVERY_COOLIFY_TOKEN is missing or contains spaces or line breaks.",
    );
  const api = client(env, fetchFn);

  let server = env.RECOVERY_SERVER_UUID;
  if (!server) {
    const servers = await api("GET", "/servers");
    if (servers.length !== 1) throw new Error("Set RECOVERY_SERVER_UUID.");
    server = servers[0].uuid;
  }
  const projects = await api("GET", "/projects");
  const project =
    projects.find((p) => p.name === manifest.project)?.uuid ??
    (await api("POST", "/projects", { name: manifest.project })).uuid;
  const existing = await api("GET", "/applications");

  for (const { app, vars, domains } of items) {
    const name = `hlg-${app.id}`;
    const found = existing.find((a) => a.name === name);
    const clash = existing.find(
      (a) =>
        a.name !== name &&
        String(a.fqdn ?? "")
          .split(",")
          .some((d) => domains.some((mine) => host(mine) === host(d))),
    );
    if (clash) {
      log(`${app.id}: skipped, another application already uses its domain.`);
      continue;
    }
    let uuid = found?.uuid;
    if (!uuid) {
      ({ uuid } = await api("POST", "/applications/public", {
        name,
        project_uuid: project,
        server_uuid: server,
        environment_name: manifest.environment,
        git_repository: manifest.repository,
        git_branch: manifest.branch,
        build_pack: "dockerfile",
        base_directory: "/",
        dockerfile_location: app.dockerfile,
        ports_exposes: app.port,
        domains: domains.join(","),
        autogenerate_domain: false,
        health_check_enabled: Boolean(app.healthPath),
        ...(app.healthPath
          ? { health_check_path: app.healthPath, health_check_port: app.port }
          : {}),
        inject_build_args_to_dockerfile: true,
        instant_deploy: false,
      }));
    }
    const data = vars
      .filter((v) => v.value)
      .map((v) => ({ key: v.name, value: v.value, is_literal: true }));
    await api("PATCH", `/applications/${uuid}/envs/bulk`, { data });
    if (app.volume) {
      const storages = await api("GET", `/applications/${uuid}/storages`);
      const mounted = storages.persistent_storages?.some(
        (s) => s.mount_path === app.volume.mountPath,
      );
      if (!mounted)
        await api("POST", `/applications/${uuid}/storages`, {
          type: "persistent",
          name: app.volume.name,
          mount_path: app.volume.mountPath,
        });
    }
    if (String(found?.status ?? "").startsWith("running")) {
      log(`${app.id}: already running, settings checked, not redeployed.`);
      continue;
    }
    await api("POST", `/deploy?uuid=${encodeURIComponent(uuid)}`);
    log(`${app.id}: deployment requested.`);
  }
}

export async function main(argv, env, fetchFn = fetch, log = console.log) {
  const bad = argv.filter((a) => !/^(--apply|--dry-run|--only=.+)$/.test(a));
  if (bad.length) throw new Error(`Unknown option: ${bad.join(" ")}`);
  const only =
    argv
      .find((a) => a.startsWith("--only="))
      ?.slice(7)
      .split(",") ?? [];
  const items = plan(env, only);
  if (argv.includes("--apply") && !argv.includes("--dry-run"))
    await apply(items, env, fetchFn, log);
  else log(describe(items));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2), process.env).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
