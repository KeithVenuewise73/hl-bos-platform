/* global setTimeout, document, window, Buffer */
// End-to-end browser test for the Professional Revenue Center, against a real PostgreSQL
// (PRC_DATABASE_URL) and the production build (`pnpm build` first). Starts its own server.
// Chromium + Playwright come from the environment (not a repo dependency).
//   PRC_DATABASE_URL=postgres://... node e2e/run.mjs [--shots <dir>]
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { tinyPdf } from "../src/test/pdf.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, "..");
const require = createRequire(import.meta.url);
const { chromium, devices } = require(
  process.env.PLAYWRIGHT_PATH ?? "/opt/node-tools/node_modules/playwright",
);
const PORT = 4711,
  BASE = `http://127.0.0.1:${PORT}`;
const shots = process.argv.includes("--shots")
  ? process.argv[process.argv.indexOf("--shots") + 1]
  : null;
if (shots) mkdirSync(shots, { recursive: true });
const env = { ...process.env, PRC_PUBLIC_URL: BASE, PRC_AI_DRAFTING: "test" };
if (!env.PRC_DATABASE_URL) throw new Error("PRC_DATABASE_URL required");

let pass = 0,
  fail = 0;
const check = (name, ok, extra = "") => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  " + extra}`);
};
const admin = (...a) =>
  execFileSync("pnpm", ["-s", "admin", ...a], {
    cwd: app,
    env,
    encoding: "utf8",
  }).trim();
const denied = async (page, url) => {
  const r = await page.goto(url);
  return (
    r.status() === 404 ||
    (await page.locator("body").innerText()).includes("could not be found")
  );
};
const tag = Math.random().toString(36).slice(2, 8);
const PW = "correct horse battery 1";
const tag0 = tag;

const server = spawn(
  path.join(app, "node_modules/.bin/next"),
  ["start", "--port", String(PORT), "--hostname", "127.0.0.1"],
  { cwd: app, env, stdio: "ignore" },
);
const stop = () => {
  try {
    server.kill();
  } catch {
    /* already gone */
  }
};
process.on("exit", stop);
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`${BASE}/api/v1/health`)).ok) break;
  } catch {
    /* starting */
  }
  await new Promise((r) => setTimeout(r, 500));
}

const browser = await chromium.launch();
try {
  // ---- provision two independent workspaces and invitations (operator tooling)
  admin("create-workspace", `k-${tag}`, "keith", "Keith L. Herman");
  admin("create-workspace", `m-${tag}`, "michelle", "Michelle");
  admin("seed", `k-${tag}`);
  admin("seed", `m-${tag}`);
  const kInvite = admin(
    "invite",
    `k-${tag}`,
    `keith-${tag}@example.test`,
    "Keith L. Herman",
  );
  const mInvite = admin(
    "invite",
    `m-${tag}`,
    `michelle-${tag}@example.test`,
    "Michelle Herman",
  );
  const kEmail = `keith-${tag}@example.test`,
    mEmail = `michelle-${tag}@example.test`;

  const desk = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const mob = await browser.newContext({ ...devices["iPhone 13"] });
  const K = await desk.newPage(),
    M = await mob.newPage();

  // ---- unauthenticated
  await K.goto(`${BASE}/dashboard`);
  check("signed-out visitor is sent to login", K.url().includes("/login"));
  check(
    "health endpoint reports ok",
    (await (await fetch(`${BASE}/api/v1/health`)).json()).status === "ok",
  );
  const lead = await fetch(`${BASE}/api/v1/discovery/batches`);
  check("batches API refuses no credential", lead.status === 401);

  // ---- invitations
  await K.goto(kInvite);
  await K.fill("input[name=password]", PW);
  await K.fill("input[name=confirm]", PW + "x");
  await K.click("button:has-text('Set password')");
  check(
    "mismatched passwords refused",
    (await K.locator(".notice.err").innerText()).includes("do not match"),
  );
  await K.fill("input[name=password]", "short");
  await K.fill("input[name=confirm]", "short");
  check(
    "short password blocked by form",
    await K.locator("input[name=password]").evaluate((e) => !e.validity.valid),
  );
  await K.fill("input[name=password]", PW);
  await K.fill("input[name=confirm]", PW);
  await K.click("button:has-text('Set password')");
  await K.waitForURL(/login/);
  check("invitation accepted, sent to login", K.url().includes("set=1"));
  await K.goto(kInvite);
  check(
    "invitation link cannot be reused",
    (await K.content()).includes("Link not valid"),
  );
  await M.goto(mInvite);
  await M.fill("input[name=password]", PW);
  await M.fill("input[name=confirm]", PW);
  await M.click("button:has-text('Set password')");
  await M.waitForURL(/login/);

  // ---- login
  await K.goto(`${BASE}/login`);
  await K.fill("input[name=email]", kEmail);
  await K.fill("input[name=password]", "wrong password!!");
  await K.click("button:has-text('Sign in')");
  await K.locator(".notice.err").waitFor();
  check("wrong password rejected", true);
  await K.fill("input[name=password]", PW);
  await K.click("button:has-text('Sign in')");
  await K.waitForURL(/dashboard/);
  await M.fill("input[name=email]", mEmail);
  await M.fill("input[name=password]", PW);
  await M.click("button:has-text('Sign in')");
  await M.waitForURL(/dashboard/);
  check(
    "Keith lands on his own dashboard",
    (await K.locator("h1").innerText()).startsWith("Keith"),
  );
  check(
    "Michelle lands on her own dashboard",
    (await M.locator("h1").innerText()).startsWith("Michelle"),
  );

  // ---- independent dashboards
  const kBody = await K.locator("main").innerText(),
    mBody = await M.locator("main").innerText();
  check(
    "Keith sees his categories",
    [
      "Traditional employment",
      "AI expert contracts",
      "Expert network consulting",
      "HSCS consulting",
      "Driver recruitment",
    ].every((s) => kBody.includes(s)),
  );
  check(
    "Michelle sees her categories",
    [
      "Healthcare administration",
      "AI contracts",
      "Educational support",
      "Virtual assistance",
      "Administrative",
    ].every((s) => mBody.includes(s)),
  );
  check(
    "Keith's dashboard has none of Michelle's categories",
    !kBody.includes("Healthcare administration") &&
      !kBody.includes("Educational support"),
  );
  check(
    "Michelle's dashboard has none of Keith's categories",
    !mBody.includes("Driver recruitment") &&
      !mBody.includes("HSCS") &&
      !mBody.includes("GLG"),
  );
  check("GLG appears for Keith only", kBody.includes("GLG") && !mBody.includes("GLG"));
  check(
    "potential revenue is labelled and separate ($150 potential, $0 received)",
    kBody.includes("$150") &&
      kBody.includes("Potential (not earned)") &&
      /\$0\s*\nReceived/.test(kBody),
  );
  check(
    "seed leads are labelled for verification",
    kBody.includes("Need verification"),
  );

  // ---- Keith's seed data: GLG record
  await K.goto(`${BASE}/consulting`);
  check(
    "GLG consulting record is in 'Screening questions received'",
    (await K.locator("main").innerText()).includes("Screening questions received"),
  );
  await K.click("a:has-text('GLG')");
  await K.waitForURL(/consulting\/[0-9a-f-]{36}/);
  const glg = await K.locator("main").innerText();
  check(
    "GLG: recruiter, rate, client, compliance, not booked",
    [
      "Louise Stephenson",
      "$300",
      "professional services firm",
      "Do not consult about current employers",
      "Not booked",
      "$150–$300",
    ].every((s) => glg.includes(s)) ||
      [
        "Louise Stephenson",
        "$300",
        "professional services firm",
        "Do not consult about current employers",
        "Not booked",
      ].every((s) => glg.includes(s)),
    glg.slice(0, 400),
  );
  const glgUrl = K.url();
  await K.selectOption("select[name=stage]", "consultation_scheduled");
  await K.click("button:has-text('Update stage')");
  await K.waitForLoadState("networkidle");
  check(
    "consulting stage change persists and is logged",
    (await K.locator("main").innerText()).includes(
      "Screening questions received → Consultation scheduled",
    ),
  );
  await K.fill("textarea[name=summary]", "Recruiter confirmed the call window.");
  await K.click("button:has-text('Add entry')");
  await K.waitForLoadState("networkidle");
  check(
    "recruiter communication recorded",
    await K.locator("main li:has-text('Recruiter confirmed the call window.')")
      .waitFor({ timeout: 8000 })
      .then(
        () => true,
        () => false,
      ),
  );
  check("Michelle cannot open Keith's engagement", await denied(M, glgUrl));

  // ---- opportunities: manual create, status, persistence across sign-out
  await K.goto(`${BASE}/discover`);
  await K.locator("summary:has-text('Add an opportunity')").click();
  await K.fill("input[name=employer]", "Acme Freight");
  await K.fill("input[name=title]", "Director of Transportation");
  await K.selectOption("select[name=category]", "employment");
  await K.fill("input[name=application_url]", "https://example.test/apply/123");
  await K.fill("input[name=comp_min]", "120000");
  await K.fill("input[name=comp_max]", "150000");
  await K.selectOption("select[name=comp_unit]", "annual");
  await K.click("button:has-text('Add to inbox')");
  await K.waitForURL(/added=1/);
  check(
    "manual opportunity appears in inbox with pay and apply link",
    (await K.locator("main").innerText()).includes("$120,000–$150,000/year") &&
      (await K.locator("a:has-text('Apply / review')").first().getAttribute("href")) !==
        null,
  );
  await K.locator("a:has-text('Director of Transportation')").first().click();
  await K.waitForURL(/opportunities\//);
  const oppUrl = K.url();
  check(
    "new opportunity has a transparent score with unknowns",
    (await K.locator("main").innerText()).includes("Confidence"),
  );
  await K.selectOption("select[name=status]", "application_submitted");
  await K.click("button:has-text('Update status')");
  await K.locator("#status .notice.err").waitFor();
  check(
    "status dropdown cannot record a submission without the confirmation",
    (await K.locator("main").innerText()).includes("No status changes yet."),
  );
  await K.selectOption("select[name=status]", "application_submitted");
  await K.check("#status input[name=confirmed]");
  await K.click("button:has-text('Update status')");
  await K.waitForURL((u) => !u.search.includes("confirm"));
  await K.waitForLoadState("networkidle");
  check(
    "status change recorded in history",
    (await K.locator("main").innerText()).includes(
      "Discovered → Application submitted",
    ),
  );
  await K.click("button:has-text('Sign out')");
  await K.waitForURL(/login/);
  await K.fill("input[name=email]", kEmail);
  await K.fill("input[name=password]", PW);
  await K.click("button:has-text('Sign in')");
  await K.waitForURL(/dashboard/);
  await K.goto(`${BASE}/pipeline`);
  check(
    "status persisted after signing out and back in",
    (await K.locator("main").innerText()).includes("Director of Transportation") &&
      (await K.locator("main").innerText()).includes("Application submitted"),
  );
  check("Michelle cannot open Keith's opportunity", await denied(M, oppUrl));

  // ---- private résumé, approved facts, saved cover letter (synthetic data only)
  const pdf = (text) => ({
    name: "Synthetic Resume.pdf",
    mimeType: "application/pdf",
    buffer: tinyPdf([text]),
  });
  const FACT =
    "Managed transportation contracts and carrier routing for a regional freight fleet.";
  const upload = async (page, file, result) => {
    await page.goto(`${BASE}/profile`);
    await page.setInputFiles("input[name=resume]", file);
    await page.click("#resume button:has-text('résumé')");
    await page.waitForURL(new RegExp(`resume=${result}(#|$)`));
  };
  const main = (page) => page.locator("main").innerText();
  await upload(
    K,
    { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf") },
    "not-pdf",
  );
  check("a file that is not a PDF is refused", (await main(K)).includes("not a PDF"));
  await K.goto(`${BASE}/profile`);
  await K.setInputFiles("input[name=resume]", {
    ...pdf("x"),
    buffer: Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(7_000_000)]),
  });
  check(
    "the browser stops a very large file before it is sent",
    await K.locator("input[name=resume]").evaluate(
      (e) =>
        e.validationMessage.includes("larger than 5 MB") && !e.form.checkValidity(),
    ),
  );
  // With the browser's own check switched off, the server still refuses.
  const unchecked = async (file) => {
    await K.goto(`${BASE}/profile`);
    await K.setInputFiles("input[name=resume]", file);
    await K.locator("input[name=resume]").evaluate((e) => e.setCustomValidity(""));
    await K.click("#resume button:has-text('résumé')");
    await K.waitForURL(/resume=too-large(#|$)/);
  };
  await unchecked({
    ...pdf("x"),
    buffer: Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(5_300_000)]),
  });
  check("an oversize file is refused", (await main(K)).includes("larger than 5 MB"));
  await upload(K, pdf(FACT), "saved");
  check(
    "upload shows file name and version",
    (await main(K)).includes("Synthetic Resume.pdf") &&
      (await main(K)).includes("Version 1"),
  );
  const file = await K.request.get(`${BASE}/profile/resume?download=1`);
  check(
    "owner downloads the exact file, uncached",
    file.status() === 200 &&
      (await file.body()).equals(tinyPdf([FACT])) &&
      file.headers()["content-disposition"].startsWith("attachment") &&
      file.headers()["cache-control"].includes("no-store"),
  );
  check(
    "signed-out download is refused",
    (await fetch(`${BASE}/profile/resume`)).status === 401,
  );
  check(
    "other workspace gets nothing, whatever it asks for",
    (await M.request.get(`${BASE}/profile/resume?workspace=k-${tag}`)).status() === 404,
  );
  await M.goto(`${BASE}/profile`);
  check(
    "other workspace does not see the file",
    !(await main(M)).includes("Synthetic Resume"),
  );
  check(
    "nothing is a fact until ticked",
    (await main(K)).includes("None approved yet."),
  );
  await K.check(`#facts input[name=fact][value="${FACT}"]`);
  await K.click("button:has-text('Approve ticked facts')");
  await K.locator("#facts li:has-text('Managed transportation')").waitFor();
  check("ticked suggestion becomes an approved fact", true);

  await K.goto(oppUrl);
  await K.click("button:has-text('Draft a cover letter')");
  const box = K.locator("textarea[name=body]");
  await box.waitFor();
  check(
    "letter is drafted from the approved fact",
    (await box.inputValue()).includes(FACT) &&
      (await main(K)).includes("Draft: not approved"),
  );
  await box.fill("Dear team,\n\nMy own edited words.");
  await K.click("button:has-text('Save and approve')");
  await K.locator("text=Saved, but not approved").waitFor();
  check(
    "approval needs the fact check box",
    (await main(K)).includes("Draft: not approved"),
  );
  await K.check("#apply input[name=reviewed]");
  await K.click("button:has-text('Save and approve')");
  await K.locator("#apply .tag.ok:has-text('Approved by you')").waitFor();
  await K.goto(oppUrl);
  check(
    "edited letter and approval persist",
    (await box.inputValue()).includes("My own edited words.") &&
      (await main(K)).includes("Approved by you"),
  );
  // Withdrawing a fact the letter states withdraws the approval.
  await box.fill(`Dear team,\n\n${FACT}`);
  await K.check("#apply input[name=reviewed]");
  await K.click("button:has-text('Save and approve')");
  await K.locator("#apply .tag.ok:has-text('Approved by you')").waitFor();
  await K.goto(`${BASE}/profile`);
  await K.click(`button[aria-label="Remove fact: ${FACT}"]`);
  await K.locator("#facts li:has-text('None approved yet.')").waitFor();
  await K.goto(oppUrl);
  check(
    "removing a fact the letter states withdraws approval",
    (await main(K)).includes("a fact you have removed") &&
      (await main(K)).includes("Draft: not approved"),
  );
  await K.goto(`${BASE}/profile`);
  await K.check(`#facts input[name=fact][value="${FACT}"]`);
  await K.click("button:has-text('Approve ticked facts')");
  await K.locator("#facts li:has-text('Managed transportation')").waitFor();
  await K.goto(oppUrl);
  await K.check("#apply input[name=reviewed]");
  await K.click("button:has-text('Save and approve')");
  await K.locator("#apply .tag.ok:has-text('Approved by you')").waitFor();
  await upload(K, pdf(`${FACT} Updated.`), "saved");
  check("replacing bumps the version", (await main(K)).includes("Version 2"));
  await K.goto(oppUrl);
  check(
    "letter is flagged after the résumé changes",
    (await main(K)).includes("résumé changed") &&
      (await main(K)).includes("Draft: not approved"),
  );
  await K.setViewportSize({ width: 390, height: 844 });
  for (const [name, url] of [
    ["letter", oppUrl],
    ["profile", `${BASE}/profile`],
  ]) {
    await K.goto(url);
    check(
      `${name} page fits a phone screen`,
      await K.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    );
    if (shots)
      await K.screenshot({ path: `${shots}/${name}-phone.png`, fullPage: true });
  }
  await K.setViewportSize({ width: 1280, height: 900 });
  await K.check("#resume input[name=confirmed]");
  await K.click("button:has-text('Delete résumé')");
  await K.waitForURL(/resume=deleted/);
  check(
    "deleted file is gone",
    (await K.request.get(`${BASE}/profile/resume`)).status() === 404,
  );
  await upload(K, pdf(FACT), "saved");
  check("version numbers are not reused", (await main(K)).includes("Version 3"));
  await M.goto(`${BASE}/discover`);
  check(
    "Michelle's inbox does not contain Keith's records",
    !(await M.locator("main").innerText()).includes("Acme Freight"),
  );

  // ---- approval cannot outlive the facts it was checked against; hostile files; fit; drafting
  {
    const letterBox = K.locator("textarea[name=body]");
    // Wait for the action's answer and the re-render, not merely for a quiet network.
    const submit = async (button) => {
      await Promise.all([
        K.waitForResponse((r) => r.request().method() === "POST"),
        K.click(`button:has-text('${button}')`),
      ]);
      await K.waitForLoadState("networkidle");
      await K.waitForTimeout(500);
    };
    const approveNow = async ({ recheck = false } = {}) => {
      await K.check("#apply input[name=reviewed]");
      if (recheck) await K.check("#apply input[name=rechecked]");
      await submit("Save and approve");
    };
    const tag = () => K.locator("#apply .tag.ok:has-text('Approved by you')");
    const addFact = async (fact) => {
      await K.goto(`${BASE}/profile`);
      await K.fill("#facts textarea[name=fact]", fact);
      await K.click("button:has-text('Add fact')");
      await K.locator(`#facts li:has-text('${fact}')`).waitFor();
    };
    const removeFact = async (fact) => {
      await K.goto(`${BASE}/profile`);
      await K.click(`button[aria-label="Remove fact: ${fact}"]`);
      await K.waitForLoadState("networkidle");
      await K.locator(`#facts li:has-text('${fact}')`).waitFor({ state: "detached" });
    };
    const EXTRA = "Trained twelve dispatchers on a new scheduling process.";

    await K.goto(oppUrl);
    await approveNow();
    check(
      "a letter drafted from an older résumé needs the extra re-check",
      (await main(K)).includes("Tick both boxes") && (await tag().count()) === 0,
    );
    await approveNow({ recheck: true });
    check("re-check then approve works", (await tag().count()) === 1);
    await submit("Save draft");
    check("saving a draft clears approval", (await tag().count()) === 0);

    await approveNow();
    await letterBox.fill("Dear team,\n\nI ran carrier agreements, in other words.");
    await approveNow();
    check("reworded letter approved", (await tag().count()) === 1);
    await addFact(EXTRA);
    await K.goto(oppUrl);
    check(
      "any change to the facts lapses approval",
      (await tag().count()) === 0 &&
        (await main(K)).includes("changed since you approved"),
    );
    await approveNow();
    await removeFact(FACT);
    await K.goto(oppUrl);
    check(
      "removing a fact lapses approval even after the letter reworded it",
      (await tag().count()) === 0 && (await main(K)).includes("no rewording"),
    );
    await approveNow();
    check("it is not re-approved without the re-check", (await tag().count()) === 0);
    await letterBox.fill(`Dear team,\n\n${FACT}`);
    await approveNow({ recheck: true });
    check(
      "a letter stating a withdrawn fact cannot be approved",
      (await main(K)).includes("it still states a fact you removed") &&
        (await tag().count()) === 0,
    );

    // Withdrawal while the letter page is open.
    await addFact(FACT);
    await K.goto(oppUrl);
    const other = await desk.newPage();
    await other.goto(`${BASE}/profile`);
    await other.click(`button[aria-label="Remove fact: ${EXTRA}"]`);
    await other
      .locator(`#facts li:has-text('${EXTRA}')`)
      .waitFor({ state: "detached" });
    await approveNow({
      recheck: (await K.locator("input[name=rechecked]").count()) > 0,
    });
    check(
      "a fact withdrawn while the page was open blocks approval",
      (await main(K)).includes("while this page was open") &&
        (await tag().count()) === 0,
    );
    // Two tabs editing one letter.
    await K.goto(oppUrl);
    await other.goto(oppUrl);
    await other.locator("textarea[name=body]").fill("Saved first, in the other tab.");
    await other.click("button:has-text('Save draft')");
    await other.waitForLoadState("networkidle");
    await letterBox.fill("Stale words from the old tab.");
    await K.click("button:has-text('Save draft')");
    await K.waitForURL(/confirm=conflict/);
    check(
      "a stale tab cannot overwrite a newer letter",
      (await letterBox.inputValue()) === "Saved first, in the other tab.",
    );
    await other.close();

    // Import, then fit
    await K.goto(`${BASE}/import`);
    await K.fill(
      "textarea[name=data]",
      JSON.stringify([
        {
          external_source_id: "fit-1",
          employer: "Fit Freight",
          title: "Director of Client Success",
          category: "employment",
          work_mode: "remote",
          description:
            "Experience managing transportation contracts. Must have a bachelor degree. Experience with Salesforce renewals.",
        },
      ]),
    );
    await K.click("button:has-text('Import')");
    await K.locator(".notice:has-text('Imported')").waitFor();
    await K.goto(`${BASE}/discover`);
    await K.locator("a:has-text('Director of Client Success')").first().click();
    await K.waitForURL(/opportunities\//);
    const fitUrl = K.url();
    const fit = await K.locator("#fit").innerText();
    check(
      "fit shows families, the supporting fact, gaps and unverified source",
      [
        "Customer success / account management",
        "Listing not verified",
        "Related fact found",
        "Check this yourself",
        "No approved fact found",
        `Your fact: ${FACT}`,
      ].every((t) => fit.includes(t)),
      fit,
    );
    check("Michelle cannot see the fit page", await denied(M, fitUrl));

    // Opt-in drafting with the synthetic test drafter
    await K.click("button:has-text('Draft with the test drafter')");
    check(
      "drafting needs consent",
      await K.locator("input[name=consent]").evaluate((e) => !e.validity.valid),
    );
    await K.check("input[name=consent]");
    await K.click("button:has-text('Draft with the test drafter')");
    await letterBox.waitFor();
    check(
      "test draft is grounded and unapproved",
      (await letterBox.inputValue()).includes(FACT) && (await tag().count()) === 0,
    );
    if (shots) {
      await K.setViewportSize({ width: 390, height: 844 });
      await K.screenshot({ path: `${shots}/fit-phone.png`, fullPage: true });
      await K.setViewportSize({ width: 1280, height: 900 });
      await K.screenshot({ path: `${shots}/fit-desktop.png`, fullPage: true });
    }
    check(
      "drafting is audited",
      Number(admin("audit-count", `k-${tag0}`, "letter.ai_draft")) === 1,
    );

    // Files that must not be stored
    const bad = async (name, buffer, result, words) => {
      await upload(K, { name, mimeType: "application/pdf", buffer }, result);
      check(`${name} is refused clearly`, (await main(K)).includes(words));
    };
    await bad(
      "broken.pdf",
      Buffer.from("%PDF-1.4 nonsense %%EOF"),
      "damaged",
      "incomplete or damaged",
    );
    check(
      "the résumé on file survives a refused upload",
      (await main(K)).includes("Version 3"),
    );
  }

  // ---- A to B to A, stale drafts, and discovery by role family
  {
    const submit = async (page, button) => {
      await Promise.all([
        page.waitForResponse((r) => r.request().method() === "POST"),
        page.click(`button:has-text('${button}')`),
      ]);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(500);
    };
    await K.goto(`${BASE}/discover`);
    await K.locator("a:has-text('Director of Client Success')").first().click();
    await K.waitForURL(/opportunities\//);
    const url = K.url().split(/[?#]/)[0];
    const body = K.locator("textarea[name=body]");
    const approved = () =>
      K.locator("#apply .tag.ok:has-text('Approved by you')").count();
    await K.check("#apply input[name=reviewed]");
    if (await K.locator("input[name=rechecked]").count())
      await K.check("#apply input[name=rechecked]");
    await submit(K, "Save and approve");
    check("approved before the A to B to A test", (await approved()) === 1);

    const other = await desk.newPage();
    const PASSING = "A passing fact that is added and then withdrawn again.";
    await other.goto(`${BASE}/profile`);
    await other.fill("#facts textarea[name=fact]", PASSING);
    await other.click("button:has-text('Add fact')");
    await other.locator(`#facts li:has-text('${PASSING}')`).waitFor();
    await other.click(`button[aria-label="Remove fact: ${PASSING}"]`);
    await other
      .locator(`#facts li:has-text('${PASSING}')`)
      .waitFor({ state: "detached" });
    await K.goto(url);
    check(
      "adding then removing a fact does not revive approval",
      (await approved()) === 0,
    );

    for (const [button, boxes] of [
      ["Draft again", []],
      ["Draft with the test drafter", ["input[name=consent]"]],
    ]) {
      await K.goto(url);
      await other.goto(url);
      await other.locator("textarea[name=body]").fill(`Newer than ${button}.`);
      await submit(other, "Save draft");
      const form = K.locator(`form:has(button:has-text('${button}'))`);
      for (const b of boxes) await form.locator(b).check();
      await form.locator("input[name=replace]").check();
      await submit(K, button);
      check(
        `${button} from a stale tab keeps the newer edit`,
        (await body.inputValue()) === `Newer than ${button}.` &&
          (await main(K)).includes("Nothing was replaced"),
      );
    }
    await other.close();

    // Discovery: ask what to search for, import the results, filter and order them.
    const token = admin("credential", `k-${tag}`, "queries-test", "1");
    const asked = await fetch(`${BASE}/api/v1/discovery/queries`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const plan = await asked.json();
    check(
      "a discovery source reads this workspace's role families only",
      asked.status === 200 &&
        plan.families.some((f) => f.key === "logistics") &&
        !plan.families.some((f) => f.key === "healthcare_admin") &&
        !JSON.stringify(plan).includes(FACT),
    );
    check(
      "search terms need a credential",
      (await fetch(`${BASE}/api/v1/discovery/queries`)).status === 401,
    );
    const lead = (id, title, description) => ({
      external_source_id: id,
      employer: `Order Co ${id}`,
      title,
      category: "employment",
      work_mode: "remote",
      description,
    });
    const sent = await fetch(`${BASE}/api/v1/discovery/import`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        batch: { source: "e2e" },
        records: [
          lead("o1", "Logistics Unknown Lead", "A friendly team."),
          lead("o2", "Logistics Gap Lead", "Experience with Salesforce renewals."),
          lead(
            "o3",
            "Logistics Match Lead",
            "Experience managing transportation contracts.",
          ),
        ],
      }),
    });
    check("results come back through the import API", sent.ok);
    await K.goto(`${BASE}/discover?family=logistics&order=facts`);
    const list = await main(K);
    const at = (s) => list.indexOf(s);
    check(
      "inbox filters by role family and orders by approved facts",
      at("Logistics Match Lead") >= 0 &&
        at("Logistics Match Lead") < at("Logistics Gap Lead") &&
        at("Logistics Gap Lead") < at("Logistics Unknown Lead") &&
        !list.includes("Director of Client Success") &&
        list.includes("relate to 1 of 1 requirements") &&
        list.includes("unknown: no requirements stated"),
      list.slice(0, 600),
    );
  }

  {
    const phone = await browser.newContext({ ...devices["iPhone 13"] });
    const P = await phone.newPage();
    await P.goto(`${BASE}/login`);
    await P.fill("input[name=email]", kEmail);
    await P.fill("input[name=password]", PW);
    await P.click("button:has-text('Sign in')");
    await P.waitForURL(/dashboard/);

    const addLead = async (employer, link) => {
      await P.goto(`${BASE}/discover`);
      await P.locator("summary:has-text('Add an opportunity')").click();
      await P.fill("input[name=employer]", employer);
      await P.fill("input[name=title]", `${employer} Manager`);
      await P.selectOption("select[name=category]", "employment");
      if (link) await P.fill("input[name=application_url]", link);
      await P.click("button:has-text('Add to inbox')");
      await P.waitForURL(/added=1/);
      await P.locator(`a:has-text('${employer} Manager')`).first().click();
      await P.waitForURL(/opportunities\//);
      return P.url().split("#")[0];
    };
    const apply = () => P.locator("#apply");
    const main = () => P.locator("main").innerText();
    const count = (text, part) => text.split(part).length - 1;
    const settle = async () => {
      await P.waitForLoadState("networkidle");
      await P.waitForTimeout(500);
    };
    const verify = async (value) => {
      await P.selectOption("select[name=verification]", value);
      await P.click("button:has-text('Save verification')");
      await settle();
    };
    const tickAndClick = async (button) => {
      await apply().locator("input[name=confirmed]").check();
      await apply().locator(`button:has-text('${button}')`).click();
      await settle();
    };
    const buttons = (name) => apply().locator(`button:has-text('${name}')`).count();
    // A hostile client: change the hidden fields and drop the "required" tick box.
    const forge = async ({ id, intent, ticked }) => {
      await apply()
        .locator("form:has(input[name=intent])")
        .evaluate(
          (form, x) => {
            if (x.id) form.querySelector("input[name=id]").value = x.id;
            if (x.intent) form.querySelector("input[name=intent]").value = x.intent;
            const box = form.querySelector("input[name=confirmed]");
            box.required = false;
            box.checked = x.ticked;
            form.requestSubmit();
          },
          { id, intent, ticked },
        );
      await settle();
    };

    await P.goto(`${BASE}/profile`);
    await P.fill("[name=headline]", "Transportation operations leader");
    await P.fill("[name=summary]", "Managed regional routing and driver teams.");
    await P.locator("form:has([name=headline]) button").click();
    await settle();

    const good = await addLead("Northway", "https://example.test/apply/north");
    check(
      "unverified lead: link can be opened to check it, but not prepared",
      (await apply().locator("a:has-text('to check it')").count()) === 1 &&
        (await buttons("Prepare application")) === 0,
    );
    await verify("verified");
    await apply().locator("button:has-text('Draft a cover letter')").click();
    await apply().locator("textarea[name=body]").waitFor();
    const drafted = await apply().locator("textarea[name=body]").inputValue();
    check(
      "cover letter uses approved facts, not pasted profile text",
      drafted.includes("Managed transportation contracts") &&
        !drafted.includes("Managed regional routing and driver teams."),
      drafted,
    );
    await apply().locator("button:has-text('Prepare application')").click();
    await settle();
    check(
      "the tick box is required before preparing",
      (await buttons("Prepare application")) === 1,
    );
    await forge({ ticked: false });
    check(
      "forged prepare without the confirmation changes nothing",
      (await main()).includes("No status changes yet."),
    );
    await forge({ intent: "submitted", ticked: true });
    check(
      "forged 'submitted' before preparing changes nothing",
      (await main()).includes("No status changes yet."),
    );
    await P.goto(good);
    await tickAndClick("Prepare application");
    check(
      "prepared: employer link opens in a new tab",
      (await apply()
        .locator("a:has-text('Apply on employer site')")
        .getAttribute("href")) === "https://example.test/apply/north" &&
        (await apply()
          .locator("a:has-text('Apply on employer site')")
          .getAttribute("target")) === "_blank",
    );
    await forge({ ticked: false });
    check(
      "forged submission without the confirmation changes nothing",
      (await buttons("Confirm submission")) === 1,
    );
    const w = await P.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    check("iPhone: apply screen has no sideways scrolling", w[0] <= w[1] + 1, `${w}`);
    check(
      "iPhone: apply button is at least 44px tall",
      (await apply().locator("button:has-text('Confirm submission')").boundingBox())
        .height >= 44,
    );
    if (shots) {
      await apply().screenshot({ path: path.join(shots, "apply-iphone.png") });
    }
    const stale = await phone.newPage();
    await stale.goto(good);
    await tickAndClick("Confirm submission");
    await stale.locator("#apply input[name=confirmed]").check();
    await stale.locator("#apply button:has-text('Confirm submission')").click();
    await stale.waitForLoadState("networkidle");
    await stale.waitForTimeout(500);
    await stale.close();
    await P.goto(good);
    const history = await main();
    check(
      "history shows each step exactly once, even after a repeat from a stale tab",
      count(history, "Discovered → Application preparing") === 1 &&
        count(history, "Application preparing → Application submitted") === 1 &&
        history.includes("Application marked submitted"),
      history.slice(-400),
    );

    const other = await addLead("Southgate", "https://example.test/apply/south");
    await verify("verified");
    const target = await addLead("Eastline", "https://example.test/apply/east");
    await verify("verified");
    await M.goto(`${BASE}/discover`);
    check(
      "Michelle's workspace does not show Keith's leads",
      !(await M.locator("main").innerText()).includes("Southgate"),
    );
    // Michelle gets a lead of her own, then points its form at Keith's lead.
    await M.locator("summary:has-text('Add an opportunity')").click();
    await M.fill("input[name=employer]", "Mapleview");
    await M.fill("input[name=title]", "Mapleview Coordinator");
    await M.selectOption("select[name=category]", { index: 0 });
    await M.fill("input[name=application_url]", "https://example.test/apply/maple");
    await M.click("button:has-text('Add to inbox')");
    await M.waitForURL(/added=1/);
    await M.locator("a:has-text('Mapleview Coordinator')").first().click();
    await M.waitForURL(/opportunities\//);
    await M.selectOption("select[name=verification]", "verified");
    await M.click("button:has-text('Save verification')");
    await M.locator("#apply button:has-text('Prepare application')").waitFor();
    await M.locator("#apply form:has(input[name=intent])").evaluate((form, id) => {
      form.querySelector("input[name=id]").value = id;
      form.querySelector("input[name=confirmed]").checked = true;
      form.requestSubmit();
    }, other.split("/").pop());
    await M.waitForLoadState("networkidle");
    await M.waitForTimeout(500);
    await P.goto(other);
    check(
      "Michelle's forged request cannot change Keith's lead",
      (await main()).includes("No status changes yet."),
    );

    await P.goto(target);
    await P.click("button:has-text('Dismiss')");
    await settle();
    check("dismissed lead cannot be prepared", (await buttons("Prepare")) === 0);
    await P.goto(other);
    await verify("expired");
    check("expired lead cannot be prepared", (await buttons("Prepare")) === 0);
    await P.goto(target);
    await P.click("button:has-text('Restore to inbox')");
    await settle();
    await verify("fraudulent");
    check(
      "fraudulent lead: no link, nothing to prepare",
      (await apply().locator("a").count()) === 0 && (await buttons("Prepare")) === 0,
    );

    await addLead("Nolink", "");
    await verify("verified");
    check(
      "lead with no link cannot be prepared and says why",
      (await buttons("Prepare")) === 0 &&
        (await apply().innerText()).includes("No application link on record."),
    );
    await addLead("Plainhttp", "http://example.test/apply/plain");
    await verify("verified");
    check(
      "plain http link is not opened or prepared, and says why",
      (await buttons("Prepare")) === 0 &&
        (await apply().locator("a[href^='http://']").count()) === 0 &&
        (await apply().innerText()).includes("not a secure https address"),
    );
    // ---- past deadline
    await P.goto(`${BASE}/discover`);
    await P.locator("summary:has-text('Add an opportunity')").click();
    await P.fill("input[name=employer]", "Lapsed");
    await P.fill("input[name=title]", "Lapsed Manager");
    await P.selectOption("select[name=category]", "employment");
    await P.fill("input[name=application_url]", "https://example.test/apply/late");
    await P.fill("input[name=deadline]", "2020-01-31");
    await P.click("button:has-text('Add to inbox')");
    await P.waitForURL(/added=1/);
    await P.locator("a:has-text('Lapsed Manager')").first().click();
    await P.waitForURL(/opportunities\//);
    const late = P.url().split("#")[0];
    await verify("verified");
    check(
      "past deadline: verified lead with a good link still cannot be prepared",
      (await main()).includes("Deadline 2020-01-31") &&
        (await buttons("Prepare")) === 0,
    );
    // The server must refuse too: borrow a prepare form and aim it at the lapsed lead.
    const open = await addLead("Westfield", "https://example.test/apply/west");
    await verify("verified");
    await forge({ id: late.split("/").pop(), ticked: true });
    await P.goto(late);
    check(
      "past deadline: forged prepare changes nothing",
      (await main()).includes("No status changes yet."),
    );

    // ---- the status form cannot be forged into an unconfirmed submission
    await P.goto(open);
    await P.locator("#status").evaluate((form) => {
      form.querySelector("select[name=status]").value = "application_submitted";
      form.querySelector("input[name=confirmed]").value = "no";
      form.querySelector("input[name=confirmed]").checked = true;
      form.requestSubmit();
    });
    await settle();
    await P.goto(open);
    check(
      "forged status request without a real confirmation changes nothing",
      (await main()).includes("No status changes yet."),
    );
    await phone.close();
  }

  // ---- a source saying "verified" is not the owner's verification
  {
    await K.goto(`${BASE}/import`);
    await K.fill(
      "textarea[name=data]",
      JSON.stringify([
        {
          external_source_id: `claim-${tag}`,
          employer: "Claimed",
          title: "Claimed Verified Role",
          category: "employment",
          verification_status: "verified",
          application_url: "https://example.test/apply/claimed",
        },
      ]),
    );
    await K.selectOption("select[name=format]", "json");
    await K.click("button:has-text('Import')");
    await K.locator(".notice:has-text('Imported')").waitFor();
    const sql = (q) =>
      execFileSync("psql", [env.PRC_DATABASE_URL, "-tAc", q], {
        encoding: "utf8",
      }).trim();
    const where = `external_source_id='claim-${tag}'`;
    check(
      "import claiming verified is stored unverified, claim kept as evidence",
      sql(
        `select verification_status || ' ' || (record->>'verification_status') from prc.opportunities where ${where}`,
      ) === "unverified verified",
    );
    const id = sql(`select id from prc.opportunities where ${where}`);
    const url = `${BASE}/opportunities/${id}`;
    const prepare = () =>
      K.locator("#apply button:has-text('Prepare application')").count();

    // A row written by the code before this change.
    sql(`update prc.opportunities set verification_status='verified' where ${where}`);
    await K.goto(url);
    check(
      "existing imported 'verified' row cannot be prepared until the owner checks",
      (await prepare()) === 0 &&
        (await K.locator("main").innerText()).includes("That is not your check"),
    );
    check(
      "and is not silently rewritten",
      sql(`select verification_status from prc.opportunities where ${where}`) ===
        "verified",
    );
    await K.selectOption("select[name=verification]", "verified");
    await K.click("button:has-text('Save verification')");
    await K.locator("#apply button:has-text('Prepare application')").waitFor();
    check("owner's own verification enables Apply", (await prepare()) === 1);
    check("Michelle cannot open the imported lead", await denied(M, url));
  }

  // ---- import: JSON preview, commit, repeat, CSV
  await K.goto(`${BASE}/import`);
  const json = JSON.stringify([
    {
      external_source_id: `e2e-${tag}-1`,
      employer: "Mercor",
      title: "Logistics Expert",
      category: "ai_expert_contract",
      comp_min: 90,
      comp_max: 120,
      comp_unit: "hourly",
      work_mode: "remote",
      new_york_eligible: "yes",
      qualification_gaps: [],
      application_url: "https://example.test/mercor",
    },
    { employer: "Bad", title: "" },
  ]);
  await K.fill("textarea[name=data]", json);
  await K.click("button:has-text('Preview')");
  await K.locator(".notice:has-text('Preview only')").waitFor();
  check(
    "JSON preview: 1 new, 1 rejected, nothing saved",
    (await K.locator("form .notice").first().innerText()).includes("1 new") &&
      (await K.locator("main form").innerText()).includes("Row 2"),
  );
  await K.click("button:has-text('Import')");
  await K.locator(".notice:has-text('Imported')").waitFor();
  check("JSON import committed", true);
  await K.click("button:has-text('Import')");
  await K.waitForTimeout(800);
  check(
    "importing the same data again creates no duplicates",
    (await K.locator("main form").innerText()).match(
      /already imported|0 new · 1 duplicates/,
    ) !== null,
  );
  await K.fill(
    "textarea[name=data]",
    "external_source_id,employer,title,category,work_mode\nc-1,Mercor,Logistics Expert,ai_expert_contract,remote\nc-2,Zeta Logistics,Fleet Manager,employment,onsite\n",
  );
  await K.selectOption("select[name=format]", "csv");
  await K.click("button:has-text('Import')");
  check(
    "CSV import: duplicate employer+title+mode skipped, new row added",
    await K.locator("main form .notice:has-text('1 new · 1 duplicates')")
      .waitFor({ timeout: 8000 })
      .then(
        () => true,
        () => false,
      ),
  );

  // ---- revenue: potential never mixed with received
  await K.goto(`${BASE}/revenue`);
  const addRev = async (status, amount) => {
    if (!(await K.locator("input[name=amount]").isVisible()))
      await K.locator("summary:has-text('Record revenue')").click();
    await K.fill("input[name=amount]", amount);
    await K.fill("input[name=date]", "2026-12-16");
    await K.selectOption("select[name=status]", status);
    await K.click("button:has-text('Save')");
    await K.locator(`ul.list li:has-text('$${amount}')`).first().waitFor();
  };
  await addRev("projected", "500");
  await addRev("received", "200");
  const tiles = await K.locator(".tiles").innerText();
  check(
    "revenue: potential $650, received $200 — kept separate",
    /\$650\s*\nPotential/.test(tiles) && /\$200\s*\nReceived/.test(tiles),
    tiles,
  );
  check(
    "revenue records persisted for Keith only",
    !(await M.goto(`${BASE}/revenue`),
    (await M.locator("main").innerText()).includes("$650")),
  );

  // ---- discovery credentials and the API
  await K.goto(`${BASE}/settings`);
  await K.click("button:has-text('Issue credential')");
  const kTok = (await K.locator("[data-testid=new-credential]").innerText()).trim();
  check(
    "credential issued once with the prc_live_ prefix",
    kTok.startsWith("prc_live_"),
  );
  await M.goto(`${BASE}/settings`);
  await M.click("button:has-text('Issue credential')");
  const mTok = (await M.locator("[data-testid=new-credential]").innerText()).trim();
  const api = (tok, body, h = {}) =>
    fetch(`${BASE}/api/v1/discovery/import`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tok}`,
        "Content-Type": "application/json",
        ...h,
      },
      body: JSON.stringify(body),
    });
  const rec = (id, o = {}) => ({
    external_source_id: id,
    employer: "Handshake AI",
    title: "Logistics Manager " + id,
    category: "ai_expert_contract",
    ...o,
  });
  let r = await api(
    kTok,
    { batch: { source: "chatgpt" }, records: [rec(`a-${tag}`)] },
    { "Idempotency-Key": `run-${tag}` },
  );
  const j1 = await r.json();
  check(
    "API import creates the record (201)",
    r.status === 201 && j1.counts.accepted === 1,
    JSON.stringify(j1),
  );
  r = await api(
    kTok,
    { batch: { source: "chatgpt" }, records: [rec(`a-${tag}`)] },
    { "Idempotency-Key": `run-${tag}` },
  );
  check("same idempotency key replays", (await r.json()).replayed === true);
  r = await api(kTok, {
    batch: { source: "chatgpt" },
    records: [rec(`a-${tag}`), rec(`b-${tag}`)],
  });
  const j3 = await r.json();
  check(
    "repeat run: duplicate skipped, new added",
    j3.counts.duplicate === 1 && j3.counts.accepted === 1,
    JSON.stringify(j3),
  );
  r = await api(kTok, {
    batch: { source: "x" },
    records: [
      rec(`w-${tag}`, { workspace_id: "11111111-1111-4111-8111-111111111111" }),
    ],
  });
  check(
    "record naming another workspace is rejected",
    (await r.json()).counts.rejected === 1,
  );
  r = await api(mTok, { batch: { source: "chatgpt" }, records: [rec(`a-${tag}`)] });
  const jm = await r.json();
  check(
    "Michelle's credential imports into HER workspace only (same ids are not duplicates of Keith's)",
    jm.counts.accepted === 1,
    JSON.stringify(jm),
  );
  await M.goto(`${BASE}/discover`);
  await K.goto(`${BASE}/discover`);
  check(
    "API-imported record visible to Keith, not Michelle's Keith-data",
    (await K.locator("main").innerText()).includes(`Logistics Manager a-${tag}`) &&
      !(await M.locator("main").innerText()).includes(`Logistics Manager b-${tag}`),
  );
  r = await api("prc_live_" + "z".repeat(43), {
    batch: { source: "x" },
    records: [rec("q")],
  });
  check("unknown credential rejected (401)", r.status === 401);
  r = await fetch(`${BASE}/api/v1/discovery/batches`, {
    headers: { Authorization: `Bearer ${kTok}` },
  });
  check("import-only credential cannot read batches (403)", r.status === 403);
  r = await api(
    kTok,
    { batch: { source: "x" }, records: [rec("dry")] },
    { "X-Dry-Run": "1" },
  );
  const jd = await r.json();
  check(
    "dry run previews without saving",
    jd.dry_run === true && jd.counts.accepted === 1,
  );
  await K.reload();
  await K.goto(`${BASE}/settings`);
  await K.locator("button:has-text('Revoke')").first().click();
  await K.waitForLoadState("networkidle");
  r = await api(kTok, { batch: { source: "x" }, records: [rec("after-revoke")] });
  check("revoked credential rejected (401)", r.status === 401);

  // ---- credential rejection matrix (expired, wrong workspace) and audit logging
  const expiredTok = admin("credential", `k-${tag}`, "expired-test", "-1");
  r = await api(expiredTok, { batch: { source: "x" }, records: [rec("after-expiry")] });
  check("expired credential rejected (401)", r.status === 401);
  const mTok2 = admin("credential", `m-${tag}`, "scope-test", "30");
  r = await api(mTok2, {
    batch: { source: "x" },
    records: [rec("cross", { workspace_id: "aaaaaaaa-0000-4000-8000-00000000000a" })],
  });
  check(
    "credential naming another workspace's id is rejected, nothing written",
    (await r.json()).counts.rejected === 1,
  );
  await K.goto(`${BASE}/discover`);
  check(
    "Keith's workspace never received the cross-workspace record",
    !(await K.locator("main").innerText()).includes("Logistics Manager cross"),
  );
  check(
    "import commits are audit-logged",
    Number(admin("audit-count", `k-${tag}`, "import.committed")) >= 2,
  );
  check(
    "denied imports are audit-logged",
    Number(admin("audit-count", `k-${tag}`, "import.denied")) >= 1,
  );
  check(
    "credential issue and revoke are audit-logged",
    Number(admin("audit-count", `k-${tag}`, "credential.issued")) >= 1 &&
      Number(admin("audit-count", `k-${tag}`, "credential.revoked")) >= 1,
  );

  // ---- brute-force guard: persistent, per-email, and not bypassable by spoofing X-Forwarded-For
  {
    const bf = await browser.newContext();
    const P = await bf.newPage();
    let lockedMsg = false;
    for (let i = 0; i < 12; i++) {
      await bf.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${i + 1}` });
      await P.goto(`${BASE}/login`);
      await P.fill("input[name=email]", "nobody-bruteforce@example.test");
      await P.fill("input[name=password]", `wrong-password-${i}`);
      await P.click("button:has-text('Sign in')");
      await P.locator(".notice.err").waitFor();
      if ((await P.locator(".notice.err").innerText()).includes("Too many"))
        lockedMsg = true;
    }
    check(
      "repeated failures lock the email even when X-Forwarded-For is rotated",
      lockedMsg,
    );
    check(
      "lockout is audit-logged",
      Number(admin("audit-count-global", "login.locked")) >= 1,
    );
    await bf.close();
  }

  // ---- notifications are per-user
  await K.goto(`${BASE}/notifications`);
  check(
    "Keith has in-app discovery notifications",
    (await K.locator("main").innerText()).includes("Discovery report"),
  );
  await M.goto(`${BASE}/notifications`);
  check(
    "Michelle sees only her own notifications",
    !(await M.locator("main").innerText()).includes("Logistics Manager b-"),
  );

  // ---- mobile responsiveness (iPhone 13)
  for (const p of [
    "/dashboard",
    "/discover",
    "/pipeline",
    "/consulting",
    "/revenue",
    "/platforms",
    "/settings",
    "/import",
  ]) {
    await M.goto(`${BASE}${p}`);
    const w = await M.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    check(`iPhone: no sideways scrolling on ${p}`, w[0] <= w[1] + 1, `${w}`);
  }
  await M.goto(`${BASE}/dashboard`);
  check(
    "iPhone: bottom navigation shows Home, Discover, Pipeline, Consulting, Revenue",
    (await M.locator("nav.bottom a").allInnerTexts()).join("|").replace(/\n/g, "") ===
      "Home|Discover|Pipeline|Consulting|Revenue" &&
      (await M.locator("nav.bottom").isVisible()),
  );
  check(
    "iPhone: touch targets are at least 44px",
    (await M.locator("nav.bottom a").first().boundingBox()).height >= 44,
  );
  check(
    "desktop: sidebar shown, bottom bar hidden",
    (await K.locator("aside.side").isVisible()) &&
      !(await K.locator("nav.bottom").isVisible()),
  );
  const mf = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
  check(
    "PWA manifest installable (name, standalone, icons)",
    mf.display === "standalone" &&
      mf.icons.length >= 2 &&
      (await fetch(`${BASE}/icon-192.png`)).ok,
  );
  check("service worker served", (await fetch(`${BASE}/sw.js`)).ok);

  // ---- Michelle's seed leads are unverified and have no invented links
  await M.goto(`${BASE}/discover`);
  const mText = await M.locator("main").innerText();
  check(
    "Michelle's 9 starting leads are labelled 'verify first' with no application link",
    (mText.match(/verify first/g) ?? []).length >= 9 &&
      mText.includes("No application link on record"),
  );

  if (shots) {
    const d2 = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 2,
      }),
      m2 = await browser.newContext({ ...devices["iPhone 13"] });
    for (const [ctx, email, tagname] of [
      [d2, kEmail, "keith-desktop"],
      [m2, kEmail, "keith-mobile"],
      [d2, mEmail, "michelle-desktop"],
      [m2, mEmail, "michelle-mobile"],
    ]) {
      const p = await ctx.newPage();
      await p.goto(`${BASE}/login`);
      await p.fill("input[name=email]", email);
      await p.fill("input[name=password]", PW);
      await p.click("button:has-text('Sign in')");
      await p.waitForURL(/dashboard/);
      await p.screenshot({
        path: path.join(shots, `${tagname}-dashboard.png`),
        fullPage: false,
      });
      await p.goto(`${BASE}/discover`);
      await p.screenshot({ path: path.join(shots, `${tagname}-discover.png`) });
      await p.context().clearCookies();
      await p.close();
    }
  }
} finally {
  await browser.close();
  stop();
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
