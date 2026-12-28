import { describe, expect, it } from "vitest";
import { connectionOptions, describeDbFailure } from "./db.ts";

const base = "postgres://u:p@host:5432/postgres";

describe("database connection", () => {
  it("leaves the URL alone without a certificate", () => {
    expect(connectionOptions(`${base}?sslmode=verify-full`, null)).toEqual({
      connectionString: `${base}?sslmode=verify-full`,
    });
  });
  it("removes URL TLS settings that would drop the certificate", () => {
    for (const q of ["?sslmode=verify-full", "?sslmode=disable&ssl=0", ""])
      expect(connectionOptions(base + q, "CA")).toEqual({
        connectionString: base,
        ssl: { ca: "CA", rejectUnauthorized: true },
      });
    expect(
      connectionOptions(`${base}?sslmode=require&application_name=prc`, "CA"),
    ).toMatchObject({
      connectionString: `${base}?application_name=prc`,
    });
  });
  it("logs a category and listed code only", () => {
    const secret = "postgres://u:hunter2@host";
    expect(describeDbFailure(Object.assign(new Error(secret), { code: "28P01" }))).toBe(
      "category=authentication code=28P01",
    );
    expect(describeDbFailure(Object.assign(new Error(secret), { code: secret }))).toBe(
      "category=other code=unlisted",
    );
    expect(describeDbFailure(new Error("database timeout"))).toBe(
      "category=timeout code=none",
    );
  });
});
