import {
  DISCLAIMER,
  HEADER_FIELDS,
  HOW_TO_USE,
  INSPECTION_ITEMS,
  PRODUCT,
  RULES,
  SOURCES,
} from "./content";
import { escapeHtml as e } from "./html";
import { coverSizeIn, spineWidthIn, TRIM, BLEED_IN } from "./kdp";

/** Margins in inches. KDP minimum for 24-150 pages without bleed: 0.375 / 0.25. */
export const MARGINS = { gutter: 0.5, outside: 0.35, top: 0.35, bottom: 0.35 };

const line = (label: string) => `<div class="line"><span>${e(label)}</span></div>`;

function formPage(n: number): string {
  return `<h2>Vehicle Inspection Report <small>No. ${n}</small></h2>
<div class="grid">${HEADER_FIELDS.map((f) => line(f.label)).join("")}</div>
<table><thead><tr><th>Item</th><th class="box">OK</th><th class="box">DEFECT</th></tr></thead><tbody>
${[...INSPECTION_ITEMS, "Other:"].map((i) => `<tr><td>${e(i)}</td><td class="box"><i></i></td><td class="box"><i></i></td></tr>`).join("")}
</tbody></table>
<p class="check"><i></i> No defect or deficiency discovered by or reported to me.</p>
<p class="label">Defects / remarks</p>${'<div class="rule"></div>'.repeat(5)}
<div class="sign">${line("Driver (print)")}${line("Driver signature")}</div>
<p class="label">Carrier or agent</p>
<p class="check"><i></i> Defects repaired &nbsp; <i></i> Repair unnecessary</p>
<div class="sign">${line("Signature")}${line("Date")}</div>
<p class="label">Next driver: report and repair certification reviewed</p>
<div class="sign">${line("Signature")}${line("Date")}</div>`;
}

function frontPages(): string[] {
  return [
    `<div class="title"><h1>${e(PRODUCT.title)}</h1><p>${e(PRODUCT.subtitle)}</p><p>${PRODUCT.formCount} report forms</p>
<div class="owner">${["This book belongs to", "Motor carrier", "USDOT no.", "First entry date", "Last entry date"].map(line).join("")}</div></div>`,
    `<h2>How to use this book</h2><ol>${HOW_TO_USE.map((s) => `<li>${e(s)}</li>`).join("")}</ol><p class="fine">${e(DISCLAIMER)}</p>`,
    `<h2>The rules, in plain language</h2>${RULES.slice(0, 4)
      .map((r) => `<h3>${e(r.cite)}</h3><p>${e(r.text)}</p>`)
      .join("")}`,
    `<h2>The rules (continued)</h2>${RULES.slice(4)
      .map((r) => `<h3>${e(r.cite)}</h3><p>${e(r.text)}</p>`)
      .join("")}`,
  ];
}

function backPages(): string[] {
  const openLog = `<h2>Open defect follow-up</h2><table class="log"><thead><tr><th>Date</th><th>Report no.</th><th>Defect</th><th>Closed</th></tr></thead><tbody>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(22)}</tbody></table>`;
  const notes = `<h2>Notes</h2>${'<div class="rule"></div>'.repeat(24)}`;
  const sources = `<h2>Sources</h2><ul class="src">${SOURCES.map((s) => `<li>${e(s)}</li>`).join("")}</ul><p class="fine">${e(DISCLAIMER)}</p>`;
  return [openLog, notes, sources, notes];
}

export function interiorPages(): string[] {
  const forms = Array.from({ length: PRODUCT.formCount }, (_, i) => formPage(i + 1));
  return [...frontPages(), ...forms, ...backPages()];
}

export function interiorHtml(): string {
  const { gutter, outside, top, bottom } = MARGINS;
  const pages = interiorPages()
    .map((body, index) => {
      // Odd pages are right-hand: the gutter is on the left.
      const right = (index + 1) % 2 === 1;
      const [l, r] = right ? [gutter, outside] : [outside, gutter];
      return `<section class="page" style="padding:${top}in ${r}in ${bottom}in ${l}in"><div class="body">${body}</div><footer style="text-align:${right ? "right" : "left"}">${index + 1}</footer></section>`;
    })
    .join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${e(PRODUCT.title)}</title><style>
@page{size:${TRIM.widthIn}in ${TRIM.heightIn}in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"DejaVu Sans",sans-serif;font-size:8.5pt;line-height:1.3;color:#000}
.page{width:${TRIM.widthIn}in;height:${TRIM.heightIn}in;display:flex;flex-direction:column;overflow:hidden;break-after:page}
.page:last-child{break-after:auto}
.body{flex:1;min-height:0;overflow:hidden}
footer{font-size:7pt}
h1{font-size:19pt;line-height:1.2;margin-bottom:10pt}
h2{font-size:11pt;margin-bottom:6pt;border-bottom:1.5pt solid #000;padding-bottom:2pt}
h2 small{float:right;font-size:8pt}
h3{font-size:8.5pt;margin:6pt 0 2pt}
ol,ul{padding-left:14pt}li{margin-bottom:5pt}
.src li{word-break:break-all;font-size:7.5pt}
.fine{margin-top:10pt;font-size:7.5pt}
.title{text-align:center;padding-top:.8in}
.owner{margin-top:1in;text-align:left}
.owner .line{height:30pt}
.grid,.sign{display:grid;grid-template-columns:1fr 1fr;column-gap:10pt}
.line{height:17pt;border-bottom:.6pt solid #000;display:flex;align-items:flex-end;font-size:7pt}
table{width:100%;border-collapse:collapse;margin-top:7pt}
th,td{border:.6pt solid #000;padding:2pt 4pt;height:15pt;text-align:left}
.box{width:44pt;text-align:center}
i{display:inline-block;width:8pt;height:8pt;border:.8pt solid #000;vertical-align:-1pt}
.check{margin-top:5pt}
.label{margin-top:6pt;font-weight:bold;font-size:7.5pt}
.rule{height:16pt;border-bottom:.6pt solid #555}
.log td{height:21pt}
</style></head><body>${pages}</body></html>`;
}

export function coverHtml(): string {
  const pages = interiorPages().length;
  const { width, height } = coverSizeIn(pages);
  const spine = spineWidthIn(pages);
  const front = BLEED_IN + TRIM.widthIn + spine;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cover</title><style>
@page{size:${width}in ${height}in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${width}in;height:${height}in;overflow:hidden;background:#12314f;color:#fff;font-family:"DejaVu Sans",sans-serif;position:relative;-webkit-print-color-adjust:exact}
.panel{position:absolute;top:${BLEED_IN + 0.5}in;width:${TRIM.widthIn - 1}in;text-align:center}
.front{left:${front + 0.5}in}.back{left:${BLEED_IN + 0.5}in;text-align:left;font-size:11pt;line-height:1.5}
h1{font-size:30pt;line-height:1.2;margin-top:1in}
.band{margin:.4in 0;height:6pt;background:#f4b400}
</style></head><body>
<div class="panel front"><h1>${e(PRODUCT.title)}</h1><div class="band"></div><p style="font-size:14pt">${e(PRODUCT.subtitle)}</p><p style="font-size:14pt;margin-top:.5in">${PRODUCT.formCount} report forms &middot; 6 x 9 in</p></div>
<div class="panel back"><p>One page per vehicle per day: the eleven items named in 49 CFR 396.11, defect notes, driver signature, repair certification and next-driver review.</p><p style="margin-top:12pt">Includes a plain-language rule summary with citations and a follow-up log for open defects.</p><p style="margin-top:12pt;font-size:8.5pt">${e(DISCLAIMER)}</p></div>
</body></html>`;
}
