// @ts-check
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

/**
 * HL-BOS flat ESLint config (ESLint 10).
 *
 * The custom rules below are not style preferences. Each one encodes a
 * security or architecture rule from the Core v1 brief that is otherwise
 * only enforced by human review -- and human review does not scale to
 * every PR across every vertical.
 */
export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/out/**", // Next.js static-export output (build artifact)
      "**/coverage/**",
      "**/*.tsbuildinfo",
      "supabase/functions/**", // Deno runtime, different lint target
      "apps/shop-pages/**", // the same Deno runtime: it imports the handler from supabase/functions
      "scripts/local-test/**", // local pgTAP runners: plain CommonJS, not part of the TS build
      // Python virtualenvs. Installed dependencies, not our source -- and some
      // of them (urllib3's emscripten worker) ship browser JS that fails a
      // Node-targeted lint. Gitignored, but ESLint walks the filesystem, not git.
      "**/.venv/**",
      "**/__pycache__/**",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        projectService: {
          // Config files (vitest.config.ts and friends) are not members of any
          // package tsconfig. Without this they fail to parse and lint reports a
          // false error on a file that is perfectly fine. Cover both the repo
          // root and one level down (per-app / per-package config files).
          allowDefaultProject: [
            "*.config.ts",
            "*.config.mts",
            "apps/*/*.config.ts",
            "apps/*/*.config.mts",
            "packages/*/*.config.ts",
            "packages/*/*.config.mts",
          ],
          // One default-project config file per app/package (next/vitest configs)
          // plus the repo root; the default cap of 8 is exceeded as the workspace
          // grows. These files are tiny, so the lint cost is negligible. There were
          // 41 when the cap was 40 and a new package tipped it over, so it is set
          // well above the count: a new package must not break lint by existing.
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING: 80,
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // ---------------------------------------------------------------------
  // Platform security rules
  // ---------------------------------------------------------------------
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Unused vars are allowed only when explicitly marked with _.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],

      // `any` erases the type safety we rely on for tenant scoping.
      "@typescript-eslint/no-explicit-any": "error",

      // Floating promises in a workflow engine mean silently dropped steps
      // and dishonest run status. This must be an error, never a warning.
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/no-misused-promises": "error",

      // Enforces the platform's provider-neutral + secret-handling rules.
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.object.name='process'][object.property.name='env'][property.name=/^NEXT_PUBLIC_.*(SECRET|KEY|TOKEN|PASSWORD)/]",
          message:
            "Secrets must never be exposed to the browser. NEXT_PUBLIC_ is browser-visible; a secret behind it is a leaked secret. Use a server-only variable and read it in a server component, route handler or Edge Function.",
        },
        {
          selector:
            "MemberExpression[object.object.name='process'][object.property.name='env'][property.name='SUPABASE_SERVICE_ROLE_KEY']",
          message:
            "Do not read SUPABASE_SERVICE_ROLE_KEY directly -- it bypasses RLS and must never reach a browser bundle. Use the audited server client factory from @hl-bos/database.",
        },
      ],

      // Direct env access defeats the validated, classified config layer.
      // @hl-bos/config is the only sanctioned reader (see its own override).
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message:
            "Read configuration from @hl-bos/config, which validates and classifies every variable at startup. Direct process.env access bypasses validation and the browser-safe/server-only classification.",
        },
      ],
    },
  },

  // @hl-bos/config is the one place allowed to touch process.env --
  // it is the module whose entire job is to read and validate it.
  {
    files: ["packages/config/src/**/*.ts"],
    rules: {
      "no-restricted-properties": "off",
    },
  },

  // The ACE hub's one boundary file: reads its container settings once and validates them.
  {
    files: ["apps/ace-hub/src/env.ts"],
    rules: {
      "no-restricted-properties": "off",
    },
  },

  // Config files and tests run in Node with looser needs.
  {
    files: ["**/*.config.{ts,mts,mjs,js}", "**/*.test.ts", "**/*.spec.ts"],
    rules: {
      "no-restricted-properties": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
    },
  },

  // The HL-BTI app's Supabase config boundary is the ONE place in that app
  // allowed to read process.env directly. A Next.js static export inlines only
  // literal `process.env.NEXT_PUBLIC_*` dot-access at build time; reading the
  // same values dynamically through @hl-bos/config's loadEnv() would NOT be
  // inlined and would be `undefined` in the browser bundle. Both values here are
  // browser-safe by the platform's own ENV_SPEC (the publishable/anon key is
  // documented as public and gated by RLS, not by secrecy), so exposing them is
  // correct, not a leak. Scoped to this single file to keep the guard everywhere else.
  {
    files: ["apps/hl-bti/src/lib/supabase.ts"],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // The Executive Portal's env boundary: the specific files that must read
  // runtime/build env directly. NEXT_PUBLIC_* must be literal dot-access to be
  // inlined; the publishable key is browser-safe by ENV_SPEC (RLS is the
  // boundary, not secrecy). Session/middleware also read NODE_ENV/HL_BOS_ENV/
  // PORTAL_DEV_ROLE to gate the (production-impossible) local dev role. Scoped
  // to these files to keep the guard everywhere else.
  {
    files: [
      "apps/executive-portal/src/lib/session.ts",
      "apps/executive-portal/src/lib/browser.ts",
      "apps/executive-portal/src/middleware.ts",
      "apps/executive-portal/src/app/api/health/route.ts",
    ],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // BarberOS (the shop's own app) env boundary — same rationale as the
  // Executive Portal, with one difference worth stating: this app has NO dev
  // bypass, so these files read only the Supabase URL and the publishable key.
  // The publishable key is browser-safe by ENV_SPEC (RLS is the boundary, not
  // secrecy) and no service-role key is read anywhere in this app -- every
  // request is made as the signed-in barber.
  {
    files: [
      "apps/barbershop/src/lib/supabase.ts",
      "apps/barbershop/src/lib/browser.ts",
      "apps/barbershop/src/middleware.ts",
    ],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // Herman Legacy Digital's env boundary — same rationale as the Executive
  // Portal. Only the auth/session, middleware, browser client, health check, the
  // intake delivery adapter and the analytics sink read env directly; scoped to
  // these files so the guard holds everywhere else. Publishable key only; no
  // service-role key is read anywhere.
  {
    files: [
      "apps/herman-legacy-digital/src/lib/session.ts",
      "apps/herman-legacy-digital/src/lib/browser.ts",
      "apps/herman-legacy-digital/src/lib/persist.ts",
      "apps/herman-legacy-digital/src/lib/btdi-persist.ts",
      "apps/herman-legacy-digital/src/middleware.ts",
      "apps/herman-legacy-digital/src/app/api/health/route.ts",
      "apps/herman-legacy-digital/src/app/api/event/route.ts",
      // The store's test-mode gate (NODE_ENV, HL_BOS_ENV, HLD_STORE_TEST_MODE).
      "apps/herman-legacy-digital/src/lib/store/mode.ts",
    ],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // HighlightAI Football's env boundary. ONE file, and deliberately the
  // narrowest of any app here: HighlightAI holds video of minors, so the
  // surface that reads configuration is kept as small as it can be. It reads
  // the Supabase URL and publishable key (both browser-safe by ENV_SPEC — the
  // publishable key is gated by RLS, not by secrecy) plus a demo-mode switch.
  // No service-role key is read anywhere in this app. NEXT_PUBLIC_* must be
  // literal dot-access to be inlined at build time, which is why @hl-bos/config's
  // dynamic loadEnv() cannot be used for these two.
  {
    files: ["apps/highlightai-football/src/lib/env.ts"],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // Herman Legacy Venture Studio (HLVS V2) env boundary — same rationale as the
  // Executive Portal. Only the auth/session, middleware, browser client and
  // health check read env directly; scoped to these files. Publishable key only;
  // no service-role key is read anywhere.
  {
    files: [
      "apps/venture-studio/src/lib/session.ts",
      "apps/venture-studio/src/lib/browser.ts",
      "apps/venture-studio/src/middleware.ts",
      "apps/venture-studio/src/app/api/health/route.ts",
      // The same two env-boundary files, as mounted inside Herman Legacy
      // Digital at /HLVS. Identical rationale and identical contents; the
      // HLD middleware covers the request gate, so only these two are listed.
      "apps/herman-legacy-digital/src/hlvs/lib/session.ts",
      "apps/herman-legacy-digital/src/hlvs/lib/browser.ts",
    ],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // Barbershop Transformation Cockpit env boundary — same rationale as HL-BTI,
  // which this app's deployment shape copies. ONE file reads process.env: the
  // Supabase client factory. A Next.js static export inlines only literal
  // `process.env.NEXT_PUBLIC_*` dot-access at build time, so reading the same
  // values through @hl-bos/config's loadEnv() would be `undefined` in the
  // browser bundle. Both values are browser-safe by the platform's own ENV_SPEC
  // (the publishable key is documented as public and gated by RLS and the
  // permission-checked RPCs, not by secrecy). No service-role key is read
  // anywhere in this app, and it has no route handler that could hold one.
  {
    files: ["apps/barberos-cockpit/src/lib/supabase.ts"],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // ATS Resume Optimizer env boundary. ONE file reads process.env: the config
  // module that every other module takes its settings from. Nothing it reads
  // is browser-visible — the Anthropic key is read on the server, used on the
  // server, and never returned to a page — so there is no NEXT_PUBLIC_ value
  // here at all.
  {
    files: [
      "apps/ats-resume-optimizer/src/lib/config.ts",
      // The browser client and the request gate must read NEXT_PUBLIC_* as
      // literal dot-access (Next inlines it into the client bundle) and must
      // run before the config module is available. Publishable key only —
      // browser-safe by ENV_SPEC, gated by RLS rather than by secrecy.
      "apps/ats-resume-optimizer/src/lib/browser.ts",
      "apps/ats-resume-optimizer/src/middleware.ts",
    ],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // 5-Star Hype Video env boundary. ONE file reads process.env: the config
  // module. Nothing it reads is browser-visible — the Anthropic key is read,
  // used and kept on the server — so there is no NEXT_PUBLIC_ value here.
  {
    files: ["apps/hype-video/src/lib/config.ts"],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  // JerseySort AI env boundary. ONE file reads process.env: the config
  // module. The Anthropic key is read and used on the server only; there is
  // no NEXT_PUBLIC_ value.
  {
    files: ["apps/jersey-sort/src/lib/config.ts"],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": "off",
    },
  },

  {
    files: ["**/*.{mjs,js}"],
    ...tseslint.configs.disableTypeChecked,
  },

  // Standalone Node scripts (governance/CI helpers) run in Node, not the
  // browser or the TS build. Give them Node globals so no-undef does not fire
  // on process/console. They still get the security lint via the shared rules.
  {
    files: ["scripts/**/*.{mjs,js}"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
        URL: "readonly",
      },
    },
  },

  // Must stay last: turns off rules that conflict with Prettier.
  prettier,
);
