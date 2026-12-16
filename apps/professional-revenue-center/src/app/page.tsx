import { SEED_LEADS } from "@hl-bos/prc-core";
export const dynamic = "force-static";

/** Honest status page. No accounts, database or discovery is connected yet, and this says so. */
export default function Home() {
  return (
    <>
      <h1>Professional Revenue Center</h1>
      <p>
        <strong>Status: not yet connected.</strong> Sign-in, the database and automated
        discovery are not live. No opportunities have been discovered, and no revenue is
        recorded.
      </p>
      <h2>Starting research leads ({SEED_LEADS.length})</h2>
      <p>
        Historical, user-reported leads waiting to be loaded into each private
        workspace. <em>None is a verified current opening</em>; none is revenue.
      </p>
      <p>
        This public status page lists lead counts only; titles stay private once
        accounts exist.
      </p>
      <ul>
        <li>Keith: {SEED_LEADS.filter((l) => l.user === "keith").length} leads</li>
        <li>
          Michelle: {SEED_LEADS.filter((l) => l.user === "michelle").length} leads
        </li>
      </ul>
    </>
  );
}
