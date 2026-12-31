// @hl-bos/revenue-bridge
//
// Revenue Center prospect export in; assessment, private demo and unsent
// proposal draft out, all keyed by the Revenue Center's own prospect ID.
// The scanning, scoring, qualification and page building are the existing
// engines; nothing here re-implements them. Nothing is sent or published.

export * from "./input.ts";
export * from "./assess.ts";
export * from "./deliverables.ts";
