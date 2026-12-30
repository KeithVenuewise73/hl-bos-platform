import { describe, expect, it } from "vitest";
import { applicationLink, PREPARABLE_STAGES } from "./assisted-application.ts";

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
  it("never prepares a submitted or closed opportunity again", () => {
    expect(PREPARABLE_STAGES).not.toContain("application_submitted");
    expect(PREPARABLE_STAGES).not.toContain("expired");
  });
});
