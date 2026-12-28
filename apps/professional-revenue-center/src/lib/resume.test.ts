import { describe, expect, it } from "vitest";
import { tinyPdf } from "../test/pdf.ts";
import {
  extractText,
  factSuggestions,
  MAX_RESUME_BYTES,
  resumeProblem,
  safeFilename,
} from "./resume.ts";

describe("résumé files", () => {
  it("judges a file by its bytes", () => {
    expect(resumeProblem(tinyPdf(["hello"]))).toBeNull();
    expect(resumeProblem(new Uint8Array())).toBe("empty");
    expect(resumeProblem(Buffer.from("PK\u0003\u0004 a docx"))).toBe("not-pdf");
    expect(resumeProblem(Buffer.from("<html>%PDF-</html>"))).toBe("not-pdf");
    expect(resumeProblem(Buffer.from("%PDF-1.4 cut off"))).toBe("damaged");
    expect(resumeProblem(Buffer.alloc(MAX_RESUME_BYTES + 1))).toBe("too-large");
  });
  it("makes a filename safe", () => {
    expect(safeFilename("../../etc/passwd")).toBe("passwd.pdf");
    expect(safeFilename('C:\\x\\My "CV"\r\n.PDF')).toBe("My _CV_.pdf");
    expect(safeFilename(".pdf")).toBe("resume.pdf");
    expect(safeFilename("a".repeat(400)).length).toBeLessThanOrEqual(124);
  });
  it("reads text without consuming the caller's bytes", async () => {
    const pdf = tinyPdf(["Led a team (of nine)"]);
    const size = pdf.length;
    expect(await extractText(pdf)).toContain("Led a team (of nine)");
    expect(pdf.length).toBe(size);
    expect(await extractText(Buffer.from("%PDF-garbage %%EOF"))).toBeNull();
  });
  it("suggests whole accomplishments and leaves out contact details", () => {
    expect(
      factSuggestions(
        [
          "Jane Example",
          "jane@example.test | (555) 010-0100 and more words to be long enough",
          "• Managed routing for a regional delivery fleet and",
          "cut missed stops by changing the dispatch schedule.",
          "",
          "EDUCATION",
        ].join("\n"),
      ),
    ).toEqual([
      "Managed routing for a regional delivery fleet and cut missed stops by changing the dispatch schedule.",
    ]);
  });
});
