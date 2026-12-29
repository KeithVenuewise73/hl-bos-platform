"use client";
import { MAX_RESUME_BYTES } from "@/lib/resume-limits.ts";

/**
 * Stops an oversized file in the browser. A request over the server's body limit never
 * reaches the upload action, so it cannot answer with a readable message.
 */
export function PdfInput() {
  return (
    <input
      type="file"
      name="resume"
      accept="application/pdf,.pdf"
      required
      onChange={(e) => {
        const size = e.target.files?.[0]?.size ?? 0;
        e.target.setCustomValidity(
          size > MAX_RESUME_BYTES ? "The file is larger than 5 MB." : "",
        );
        e.target.reportValidity();
      }}
    />
  );
}
