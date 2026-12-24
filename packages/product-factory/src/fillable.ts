/**
 * A small PDF writer for the fillable download (US Letter, AcroForm fields).
 *
 * It uses the built-in Helvetica fonts, which are not embedded. That is fine
 * for a file a buyer opens, and NOT fine for KDP print: the print interior is
 * produced separately with embedded fonts.
 */
import {
  DISCLAIMER,
  HEADER_FIELDS,
  HOW_TO_USE,
  INSPECTION_ITEMS,
  PRODUCT,
  RULES,
  SOURCES,
} from "./content";

interface Field {
  name: string;
  kind: "text" | "multiline" | "check";
  rect: [number, number, number, number];
}

const HEIGHT = 792;

function pdfString(value: string): string {
  return `(${value.replace(/[\\()]/g, (c) => `\\${c}`)})`;
}

/** Wrap by character count; generous for Helvetica at the sizes used here. */
export function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > max && current) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  return lines;
}

class Page {
  ops: string[] = [];
  fields: Field[] = [];

  text(x: number, y: number, value: string, size = 9, bold = false): void {
    this.ops.push(
      `BT /${bold ? "B" : "F"} ${size} Tf ${x} ${HEIGHT - y} Td ${pdfString(value)} Tj ET`,
    );
  }

  rule(x: number, y: number, width: number): void {
    this.ops.push(`0.6 w ${x} ${HEIGHT - y} m ${x + width} ${HEIGHT - y} l S`);
  }

  field(
    name: string,
    kind: Field["kind"],
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    this.fields.push({ name, kind, rect: [x, HEIGHT - y - h, x + w, HEIGHT - y] });
  }

  check(name: string, x: number, y: number): void {
    this.field(name, "check", x, y, 11, 11);
  }

  labelled(name: string, label: string, x: number, y: number, w: number): void {
    this.text(x, y + 11, label, 8);
    this.field(name, "text", x + 90, y, w - 90, 15);
    this.rule(x + 90, y + 16, w - 90);
  }
}

function formPage(): Page {
  const p = new Page();
  p.text(40, 44, PRODUCT.title, 15, true);
  p.text(40, 58, "One report per vehicle per day. Save a new copy for each report.", 8);
  HEADER_FIELDS.forEach((f, i) => {
    p.labelled(f.id, f.label, i % 2 ? 316 : 40, 70 + Math.floor(i / 2) * 21, 256);
  });
  p.text(40, 150, "Item", 9, true);
  p.text(470, 150, "OK", 9, true);
  p.text(520, 150, "DEFECT", 9, true);
  [...INSPECTION_ITEMS, "Other (describe below)"].forEach((item, i) => {
    const y = 158 + i * 19;
    const key = i < INSPECTION_ITEMS.length ? `item${i + 1}` : "other";
    p.text(40, y + 9, item);
    p.check(`${key}_ok`, 472, y);
    p.check(`${key}_defect`, 532, y);
    p.rule(40, y + 15, 532);
  });
  p.check("no_defects", 40, 392);
  p.text(56, 401, "No defect or deficiency discovered by or reported to me.");
  p.text(40, 422, "Defects / remarks", 9, true);
  p.ops.push(`0.6 w 40 ${HEIGHT - 526} 532 98 re S`);
  p.field("remarks", "multiline", 40, 428, 532, 98);
  p.labelled("driver_name", "Driver (print)", 40, 538, 256);
  p.labelled("driver_signature", "Driver signature", 316, 538, 256);
  p.text(40, 580, "Carrier or agent", 9, true);
  p.check("repaired", 40, 588);
  p.text(56, 597, "Defects repaired");
  p.check("unnecessary", 170, 588);
  p.text(186, 597, "Repair unnecessary");
  p.labelled("carrier_signature", "Signature", 40, 608, 256);
  p.labelled("carrier_date", "Date", 316, 608, 256);
  p.text(40, 648, "Next driver: report and repair certification reviewed", 9, true);
  p.labelled("review_signature", "Signature", 40, 656, 256);
  p.labelled("review_date", "Date", 316, 656, 256);
  wrap(DISCLAIMER, 130).forEach((l, i) => p.text(40, 700 + i * 10, l, 7));
  return p;
}

function rulesPage(): Page {
  const p = new Page();
  let y = 48;
  const block = (value: string, size = 9, bold = false) => {
    for (const l of wrap(value, size < 8 ? 125 : 100)) {
      p.text(40, y, l, size, bold);
      y += size + 3;
    }
  };
  block("How to use", 12, true);
  HOW_TO_USE.forEach((s, i) => block(`${i + 1}. ${s}`));
  y += 10;
  block("The rules, in plain language", 12, true);
  for (const r of RULES) {
    block(r.cite, 9, true);
    block(r.text);
    y += 5;
  }
  block("Sources", 10, true);
  SOURCES.forEach((s) => block(s, 7));
  if (y > HEIGHT - 30) throw new Error("rules page overflows");
  return p;
}

export function fillablePdf(): Uint8Array {
  const objects: string[] = [];
  const reserve = () => objects.push("");
  const set = (id: number, body: string) => {
    objects[id - 1] = body;
  };
  const add = (body: string) => {
    const id = reserve();
    set(id, body);
    return id;
  };
  const stream = (dict: string, data: string) =>
    add(`<< ${dict} /Length ${data.length} >>\nstream\n${data}\nendstream`);

  const catalog = reserve();
  const pagesId = reserve();
  const font = (base: string) =>
    add(
      `<< /Type /Font /Subtype /Type1 /BaseFont /${base} /Encoding /WinAnsiEncoding >>`,
    );
  const regular = font("Helvetica");
  const bold = font("Helvetica-Bold");
  const fonts = `<< /F ${regular} 0 R /B ${bold} 0 R /Helv ${regular} 0 R >>`;
  const appearance = (data: string) =>
    stream("/Type /XObject /Subtype /Form /BBox [0 0 11 11]", data);
  const boxOff = appearance("0.8 w 0.5 0.5 10 10 re S");
  const boxOn = appearance("0.8 w 0.5 0.5 10 10 re S 1.4 w 2 2 m 9 9 l 2 9 m 9 2 l S");

  const fieldIds: number[] = [];
  const pageIds = [formPage(), rulesPage()].map((page) => {
    const pageId = reserve();
    const content = stream("", page.ops.join("\n"));
    const annots = page.fields.map((f) => {
      const common = `/Type /Annot /Subtype /Widget /F 4 /P ${pageId} 0 R /T ${pdfString(f.name)} /Rect [${f.rect.join(" ")}]`;
      const id = add(
        f.kind === "check"
          ? `<< ${common} /FT /Btn /V /Off /AS /Off /AP << /N << /Yes ${boxOn} 0 R /Off ${boxOff} 0 R >> >> >>`
          : `<< ${common} /FT /Tx /DA (/Helv 9 Tf 0 g)${f.kind === "multiline" ? " /Ff 4096" : ""} >>`,
      );
      fieldIds.push(id);
      return `${id} 0 R`;
    });
    set(
      pageId,
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 ${HEIGHT}] /Resources << /Font ${fonts} >> /Contents ${content} 0 R /Annots [${annots.join(" ")}] >>`,
    );
    return pageId;
  });

  set(
    pagesId,
    `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((i) => `${i} 0 R`).join(" ")}] >>`,
  );
  set(
    catalog,
    `<< /Type /Catalog /Pages ${pagesId} 0 R /AcroForm << /Fields [${fieldIds.map((i) => `${i} 0 R`).join(" ")}] /NeedAppearances true /DR << /Font ${fonts} >> /DA (/Helv 9 Tf 0 g) >> >>`,
  );

  let out = "%PDF-1.7\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character is Latin-1, so string offsets equal byte offsets.
  return Uint8Array.from(out, (c) => {
    const code = c.charCodeAt(0);
    if (code > 255) throw new Error(`non Latin-1 character: ${c}`);
    return code;
  });
}
