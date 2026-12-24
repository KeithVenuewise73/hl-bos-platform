import {
  DISCLAIMER,
  HEADER_FIELDS,
  INSPECTION_ITEMS,
  PRODUCT,
  RULES,
  SOURCES,
} from "./content";
import { escapeHtml as e } from "./html";

// Browser code for the app. All stored text is rendered with textContent.
const SCRIPT = `
const KEY = "dvir-records-v1";
const form = document.getElementById("form");
const list = document.getElementById("records");
const message = document.getElementById("message");
function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; }
  catch { return null; }
}
function save(records) {
  try { localStorage.setItem(KEY, JSON.stringify(records)); return true; }
  catch { message.textContent = "This browser would not save the record. Print the form instead."; return false; }
}
const isOpen = (r) => r.defects.length > 0 && !r.repair;
function el(tag, text) { const n = document.createElement(tag); if (text) n.textContent = text; return n; }
function action(label, run) { const b = el("button", label); b.type = "button"; b.onclick = run; return b; }
function update(id, key, value) {
  const records = load();
  records.find((r) => r.id === id)[key] = value;
  if (save(records)) render();
}
function render() {
  const records = load();
  list.textContent = "";
  if (records === null) { message.textContent = "Saved records could not be read. Nothing has been overwritten."; return; }
  if (!records.length) list.append(el("p", "No reports saved on this device yet."));
  for (const r of records.slice().reverse()) {
    const card = el("article");
    card.append(el("h3", r.date + " - vehicle " + r.vehicle));
    card.append(el("p", r.defects.length ? "DEFECTS: " + r.defects.join("; ") : "No defects recorded."));
    if (r.remarks) card.append(el("p", "Remarks: " + r.remarks));
    card.append(el("p", "Driver: " + r.driver + (r.carrier ? " | Carrier: " + r.carrier : "") + (r.trailer ? " | Trailer: " + r.trailer : "") + (r.odometer ? " | Odometer: " + r.odometer : "") + (r.location ? " | " + r.location : "")));
    if (r.repair) card.append(el("p", "Carrier certification: " + r.repair.result + " - " + r.repair.name + ", " + r.repair.date));
    if (r.review) card.append(el("p", "Reviewed by next driver: " + r.review.name + ", " + r.review.date));
    const today = new Date().toLocaleDateString("en-CA");
    if (isOpen(r)) {
      card.className = "open";
      for (const result of ["Repaired", "Repair unnecessary"]) card.append(action(result + "...", () => {
        const name = (prompt("Name of carrier or agent certifying: " + result) || "").trim();
        if (name) update(r.id, "repair", { result, name, date: today });
      }));
    } else if (!r.review) {
      card.append(action("Next driver reviewed...", () => {
        const name = (prompt("Name of the driver who reviewed this report") || "").trim();
        if (name) update(r.id, "review", { name, date: today });
      }));
    }
    list.append(card);
  }
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const record = { id: Date.now() + "-" + Math.random().toString(36).slice(2), defects: [], repair: null, review: null };
  for (const k of ["date","carrier","vehicle","trailer","odometer","location","remarks","driver"]) record[k] = String(data.get(k) || "").trim();
  for (const box of form.querySelectorAll("fieldset[data-item]")) {
    if (box.querySelector("input:checked").value === "defect") record.defects.push(box.dataset.item);
  }
  const other = String(data.get("other") || "").trim();
  if (other) record.defects.push("Other: " + other);
  if (record.defects.length && !record.remarks && !other) { message.textContent = "Describe the defect in Remarks before saving."; return; }
  const records = load();
  if (records === null) return;
  const earlier = records.some((r) => r.vehicle === record.vehicle && isOpen(r));
  records.push(record);
  if (!save(records)) return;
  form.reset();
  message.textContent = "Report saved on this device." + (earlier ? " This vehicle has an earlier report with an uncertified defect." : "");
  render();
});
document.getElementById("export").onclick = () => {
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([localStorage.getItem(KEY) || "[]"], { type: "application/json" }));
  a.download = "inspection-reports.json";
  a.click();
};
document.getElementById("print").onclick = () => window.print();
render();
`;

export function appHtml(): string {
  const input = (id: string, label: string) =>
    `<label>${e(label)}<input name="${id}" ${id === "date" ? 'type="date" required' : id === "vehicle" ? "required" : ""}></label>`;
  const items = INSPECTION_ITEMS.map(
    (item, i) =>
      `<fieldset data-item="${e(item)}"><legend>${e(item)}</legend><label><input type="radio" name="item${i + 1}" value="ok" required> OK</label><label class="bad"><input type="radio" name="item${i + 1}" value="defect"> Defect</label></fieldset>`,
  ).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${e(PRODUCT.title)}</title><style>
body{font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;padding:12px;color:#111;background:#fff}
h1{font-size:1.35rem}label{display:block;margin:8px 0;overflow-wrap:anywhere}
input:not([type=radio]),textarea{display:block;width:100%;box-sizing:border-box;font:inherit;padding:8px}
fieldset{border:1px solid #bbb;border-radius:6px;margin:8px 0;display:flex;gap:24px}
fieldset label{margin:4px 0;min-width:80px}.bad{color:#a40000}
button{font:inherit;padding:10px 14px;margin:6px 8px 6px 0}
article{border:1px solid #bbb;border-radius:6px;padding:8px 12px;margin:8px 0;overflow-wrap:anywhere}
article.open{border:2px solid #a40000}
#message{font-weight:bold}
@media print{form,button,details,#message{display:none}}
</style></head><body>
<h1>${e(PRODUCT.title)}</h1>
<p>Reports stay on this device only. Clearing browser data deletes them, so export or print. A typed name may not meet your carrier's requirement for an electronic signature.</p>
<form id="form">${HEADER_FIELDS.map((f) => input(f.id, f.label)).join("")}
${items}
<label>Other defect (not on the list)<input name="other"></label>
<label>Remarks<textarea name="remarks" rows="3"></textarea></label>
<label>Driver name (signature)<input name="driver" required></label>
<button type="submit">Save report</button></form>
<p id="message" role="status"></p>
<h2>Saved reports</h2><button type="button" id="print">Print</button><button type="button" id="export">Export</button>
<div id="records"></div>
<details><summary>The rules, in plain language</summary>${RULES.map((r) => `<h3>${e(r.cite)}</h3><p>${e(r.text)}</p>`).join("")}<ul>${SOURCES.map((s) => `<li>${e(s)}</li>`).join("")}</ul></details>
<p><small>${e(DISCLAIMER)}</small></p>
<script>${SCRIPT}</script></body></html>`;
}
