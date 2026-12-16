/** Starting platform directory (names and categories from the brief). Websites, legitimacy and fees are NOT asserted: every entry starts unverified. */
export interface PlatformSeed {
  name: string;
  category: "ai_contract" | "expert_network" | "job_board" | "contracting";
  users: ("keith" | "michelle")[];
}
const both = ["keith", "michelle"] as const;
const k = ["keith"] as const;
const mk = (
  category: PlatformSeed["category"],
  users: readonly ("keith" | "michelle")[],
  names: string[],
): PlatformSeed[] => names.map((name) => ({ name, category, users: [...users] }));
export const PLATFORM_DIRECTORY: readonly PlatformSeed[] = [
  ...mk("ai_contract", both, [
    "Micro1",
    "Mercor",
    "OpenTrain AI",
    "Handshake AI",
    "Alignerr",
    "AfterQuery",
    "Outlier",
    "Turing",
    "DataAnnotation",
    "Mindrift",
    "Invisible Technologies",
    "TELUS Digital",
    "Welocalize",
    "RWS",
    "OneForma",
    "Appen",
  ]),
  ...mk("expert_network", k, [
    "GLG",
    "AlphaSights",
    "Guidepoint",
    "Third Bridge",
    "proSapient",
    "Atheneum",
    "Dialectica",
    "NewtonX",
    "Coleman Research",
    "Capvision",
    "AlphaSense Expert Insights",
    "Silverlight Research",
  ]),
  ...mk("job_board", both, ["Indeed", "LinkedIn Jobs", "ZipRecruiter", "Glassdoor"]),
  ...mk("contracting", both, [
    "Upwork",
    "Contra",
    "FlexJobs",
    "Working Solutions",
    "Liveops",
    "Time Etc",
    "Boldly",
  ]),
];
