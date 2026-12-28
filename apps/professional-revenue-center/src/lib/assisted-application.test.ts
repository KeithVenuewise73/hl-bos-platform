import { describe, expect, it } from "vitest";
import {
  applicationDraft,
  applicationLink,
  PREPARABLE_STAGES,
} from "./assisted-application.ts";

describe("assisted applications", () => {
  it("accepts HTTPS application links and rejects unsafe or credentialed links", () => {
    expect(applicationLink("https://example.com/jobs/123")).toBe(
      "https://example.com/jobs/123",
    );
    for (const link of [
      null,
      "javascript:alert(1)",
      "http://example.com",
      "https://a:b@example.com",
      "not a URL",
    ]) {
      expect(applicationLink(link)).toBeNull();
    }
  });
  it("uses only supplied profile and opportunity details", () => {
    const draft = applicationDraft(
      { title: "Ops Manager", employer: "Example" },
      { headline: "Logistics", summary: "Managed routing." },
      "Applicant",
    );
    expect(draft).toContain("Ops Manager");
    expect(draft).toContain("Managed routing.");
    expect(draft).toContain("Applicant");
    expect(draft).not.toContain("certified");
    expect(
      applicationDraft({ title: "Ops", employer: "Example" }, {}, "Applicant"),
    ).toBe("");
  });
  it("never prepares a submitted or closed opportunity again", () => {
    expect(PREPARABLE_STAGES).not.toContain("application_submitted");
    expect(PREPARABLE_STAGES).not.toContain("expired");
  });
});
