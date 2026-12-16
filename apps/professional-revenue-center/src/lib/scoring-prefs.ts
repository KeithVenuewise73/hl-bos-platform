import type { Preferences } from "@hl-bos/prc-core";

/** Default scoring preferences per dashboard kind, from the brief. Confirmed credentials start EMPTY: nothing is assumed held. */
export function prefsFor(kind: string): Preferences {
  if (kind === "michelle")
    return {
      experienceKeywords: [
        "medical office",
        "scheduling",
        "administrative",
        "customer service",
        "reception",
        "patient intake",
        "office manager",
        "virtual assistant",
        "classroom aide",
        "school clerical",
        "data annotation",
      ],
      minHourly: 20,
      targetHourlyLow: 30,
      targetHourlyHigh: 85,
      homeRegionKeywords: ["buffalo", "western new york", "wny", "ny"],
      confirmedCredentials: [],
      excludedEmployers: [],
    };
  return {
    experienceKeywords: [
      "logistics",
      "transportation",
      "supply chain",
      "warehouse",
      "fleet",
      "last mile",
      "delivery",
      "operations",
      "driver",
      "safety",
      "dispatch",
      "distribution",
      "recruit",
      "route",
    ],
    minHourly: 40,
    targetHourlyLow: 75,
    targetHourlyHigh: 150,
    minAnnual: 100000,
    targetAnnualLow: 130000,
    targetAnnualHigh: 200000,
    homeRegionKeywords: ["buffalo", "western new york", "wny", "ny"],
    confirmedCredentials: [],
    excludedEmployers: ["Buffalo Biodiesel"],
  };
}
