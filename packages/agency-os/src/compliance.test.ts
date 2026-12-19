import { describe, expect, it } from "vitest";

import {
  COMPLIANCE_MATRIX,
  EMAIL_OUTREACH_ITEMS,
  ITEM_SCOPES,
  SERVICE_SCOPES,
  assertEmailOutreachCleared,
  emailOutreachReadiness,
  emptyState,
  prepareForSending,
  serviceReadiness,
  type ServiceKey,
} from "./index.ts";

const nums = (r: { open: { n: number }[] }) =>
  r.open.map((i) => i.n).sort((a, b) => a - b);

describe("compliance by service: one open question does not stop unrelated work", () => {
  it("every one of the 22 matrix items belongs to at least one scope", () => {
    for (const i of COMPLIANCE_MATRIX)
      expect(ITEM_SCOPES[i.n]?.length, `item ${i.n}`).toBeGreaterThan(0);
    expect(COMPLIANCE_MATRIX).toHaveLength(22);
  });
  it("New York employment-agency licensing (13) and recruitment advertising (9) matter to recruitment only", () => {
    for (const k of Object.keys(SERVICE_SCOPES) as ServiceKey[]) {
      const open = nums(serviceReadiness(k, []));
      if (k === "driver_recruitment")
        expect(open).toEqual(expect.arrayContaining([9, 13]));
      else expect(open).not.toEqual(expect.arrayContaining([13]));
    }
    expect(emailOutreachReadiness([]).open.some((i) => i.n === 13 || i.n === 9)).toBe(
      false,
    );
  });
  it("selling the $495 assessment needs terms, tax, wording, payment and intake-form items, and not recruitment items", () => {
    expect(nums(serviceReadiness("hscs_assessment", []))).toEqual([10, 16, 19, 21, 22]);
  });
  it("clearing items shrinks only the work they apply to", () => {
    const r = serviceReadiness("hscs_assessment", [10, 16, 19, 21, 22]);
    expect(r.ready).toBe(true);
    expect(serviceReadiness("driver_recruitment", [10, 16, 19, 21, 22]).ready).toBe(
      false,
    );
    expect(serviceReadiness("website", [10, 16, 19, 21, 22]).ready).toBe(false);
  });
  it("unresolved recruitment licensing leaves every non-recruitment service unaffected", () => {
    const everythingButRecruitment = COMPLIANCE_MATRIX.map((i) => i.n).filter(
      (n) => n !== 9 && n !== 13,
    );
    for (const k of [
      "hscs_assessment",
      "website",
      "hosting_basic",
      "managed_presence",
    ] as ServiceKey[])
      expect(
        serviceReadiness(k, everythingButRecruitment).open.some((i) => i.n === 13),
      ).toBe(false);
    expect(emailOutreachReadiness(everythingButRecruitment).ready).toBe(true);
  });
});

describe("outreach gate on the step that prepares text for sending", () => {
  it("refuses until a reviewer clears every email-outreach item, naming what is open", () => {
    const s = emptyState();
    expect(() => assertEmailOutreachCleared(s)).toThrow(
      /blocked until a legal reviewer clears/,
    );
    expect(() => assertEmailOutreachCleared(s)).toThrow(
      /No reviewer has been appointed/,
    );
    s.settings = { legalCleared: EMAIL_OUTREACH_ITEMS.slice(1) };
    expect(() => assertEmailOutreachCleared(s)).toThrow(
      new RegExp(`#${EMAIL_OUTREACH_ITEMS[0]}`),
    );
    s.settings = { legalCleared: EMAIL_OUTREACH_ITEMS };
    expect(() => assertEmailOutreachCleared(s)).not.toThrow();
  });
  it("is on the path that produces the text to copy: an unknown draft still fails first, an approved one is stopped by the gate", () => {
    const s = emptyState();
    expect(() => prepareForSending(s, "nope")).toThrow(/does not exist/);
    s.drafts.push({
      id: "d1",
      companyId: "c",
      contactId: "k",
      division: "hscs_consulting",
      subject: "s",
      body: "b",
      template: "t",
      kind: "initial_intro",
      writer: "person",
      status: "approved",
      createdAt: "2026-12-19T00:00:00Z",
    } as never);
    expect(() => prepareForSending(s, "d1")).toThrow(
      /blocked until a legal reviewer clears/,
    );
  });
});
