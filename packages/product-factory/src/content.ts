/**
 * The single content source for the first product. Every format is generated
 * from this file.
 *
 * PRODUCT STATUS: proposed, not approved. Nothing is published or listed.
 *
 * Regulatory text is a plain-language paraphrase. It was checked on 2026-12-24
 * through web search results of ecfr.gov, law.cornell.edu and
 * federalregister.gov. The pages themselves could not be fetched from the build
 * machine, so read them directly before any publication.
 */

export const VERIFIED_ON = "2026-12-24";

export const PRODUCT = {
  title: "Driver's Daily Vehicle Inspection Logbook",
  subtitle: "Vehicle inspection report forms for truck and fleet drivers",
  formCount: 92,
} as const;

/** 49 CFR 396.11(a)(1): parts and accessories the report must cover, at least. */
export const INSPECTION_ITEMS: readonly string[] = [
  "Service brakes, including trailer brake connections",
  "Parking brake",
  "Steering mechanism",
  "Lighting devices and reflectors",
  "Tires",
  "Horn",
  "Windshield wipers",
  "Rear vision mirrors",
  "Coupling devices",
  "Wheels and rims",
  "Emergency equipment",
];

export const HEADER_FIELDS: readonly { id: string; label: string }[] = [
  { id: "date", label: "Date" },
  { id: "carrier", label: "Motor carrier" },
  { id: "vehicle", label: "Truck / tractor no." },
  { id: "trailer", label: "Trailer no(s)." },
  { id: "odometer", label: "Odometer" },
  { id: "location", label: "Location" },
];

export const HOW_TO_USE: readonly string[] = [
  "Use one form for each vehicle, at the end of each day's work.",
  "Mark every item OK or DEFECT. Describe each defect in your own words.",
  "Sign the report. Give it to your motor carrier.",
  "The carrier or its agent records the repair, or why none is needed, and signs.",
  "Before driving, the next driver reviews the report and signs when the rule requires it.",
  "Keep the report and both certifications for three months from the report date. Copy or scan the page if your carrier holds the original.",
];

export const RULES: readonly { cite: string; text: string }[] = [
  {
    cite: "49 CFR 396.11(a)",
    text: "Motor carriers must require drivers to report, and drivers must prepare a report in writing at the end of each day's work on each vehicle operated, covering at least the items on the form. The report identifies the vehicle and lists any defect or deficiency, found by or reported to the driver, that would affect safe operation or cause a mechanical breakdown.",
  },
  {
    cite: "49 CFR 396.11(a), no defects",
    text: "A report is not required when no defect or deficiency is found by or reported to the driver. Some carriers choose to record a no-defect inspection anyway; this book allows for that.",
  },
  {
    cite: "49 CFR 396.11(a), repairs",
    text: "Before the vehicle is operated again, the carrier must repair any listed defect likely to affect safety, and certify on the report that the defect was repaired or that repair is unnecessary.",
  },
  {
    cite: "49 CFR 396.11(a), retention and exceptions",
    text: "The carrier keeps the report, the repair certification and the driver's review certification for three months from the date the report was prepared. Section 396.11 does not apply to a private motor carrier of passengers (nonbusiness), a driveaway-towaway operation, or a motor carrier operating only one commercial motor vehicle. Intermodal equipment has its own item list, which this book does not cover.",
  },
  {
    cite: "49 CFR 396.13",
    text: "Before driving, the driver must be satisfied the vehicle is in safe operating condition, review the last inspection report when 396.11 requires it, and sign it to acknowledge the review and the repair certification. No signature is needed for defects listed on a towed unit that is no longer part of the combination.",
  },
  {
    cite: "49 CFR 392.7(a)",
    text: "A commercial motor vehicle must not be driven unless the driver is satisfied that the listed parts and accessories are in good working order, and the driver must use them when needed.",
  },
  {
    cite: "Electronic records",
    text: "Reports may be created and kept electronically under 49 CFR 390.32 (final rule published February 19, 2026, effective March 23, 2026).",
  },
];

export const SOURCES: readonly string[] = [
  "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-396/section-396.11",
  "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-396/section-396.13",
  "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-III/subchapter-B/part-392/subpart-A/section-392.7",
  "https://www.federalregister.gov/documents/2026/02/19/2026-03264/electronic-driver-vehicle-inspection-reports",
];

export const DISCLAIMER = `This is a record-keeping aid, not legal advice, and it is not issued or endorsed by FMCSA or the U.S. Department of Transportation. Rules change and state rules may add requirements. Check the current regulations. Summary checked ${VERIFIED_ON}.`;
