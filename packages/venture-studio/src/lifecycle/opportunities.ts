/**
 * The opportunities under consideration. These are HLG's JUDGEMENT about what could be built: the features, price,
 * effort and message are proposals. Everything about competitors comes from the research records instead.
 */
import type { OpportunityDef } from "./prospectus";
import type { BuildSpec } from "./spec";

type Short = Omit<
  OpportunityDef,
  "fit" | "estimate" | "price" | "marketing" | "compliance"
> & {
  internal?: string[];
  served?: string[];
  related?: string[];
  expertise?: string[];
  days: [number, number];
  run: number;
  external?: string[];
  regulated?: boolean;
  setup?: number;
  monthly: [string, number][];
  extras?: string[];
  position: string;
  message: string;
  channels: string[];
  criteria: string;
  demo: string;
  partners?: string[];
};

const define = (s: Short): OpportunityDef => {
  const {
    internal = [],
    served = [],
    related = [],
    expertise = [],
    days,
    run,
    external = [],
    regulated = false,
    setup = 0,
    monthly,
    extras = [],
    position,
    message,
    channels,
    criteria,
    demo,
    partners = [],
    ...rest
  } = s;
  return {
    ...rest,
    fit: {
      internalUsers: internal,
      servedIndustries: served,
      relatedProducts: related,
      expertise,
    },
    estimate: { days, monthlyRunUsd: run, externalServices: external, regulated },
    price: {
      setupUsd: setup,
      tiers: monthly.map(([name, monthlyUsd]) => ({ name, monthlyUsd })),
      extras,
    },
    marketing: {
      positioning: position,
      message,
      channels,
      prospectCriteria: criteria,
      outreach:
        s.audience === "consumer"
          ? "Content, search and referral. No unsolicited messages."
          : "Individual emails through the Agency, each approved by a person before sending.",
      demo,
      partners,
      launch:
        "Pilot with a few users, fix what they hit, then open sign-up once billing works.",
    },
    compliance: regulated
      ? ["Privacy review before sale", "Data retention and deletion policy"]
      : ["Privacy policy and terms"],
  };
};

const text = (name: string, required = false) => ({
  name,
  type: "text" as const,
  required,
});
const date = (name: string, required = false) => ({
  name,
  type: "date" as const,
  required,
});
const num = (name: string) => ({ name, type: "number" as const, required: false });
const bool = (name: string) => ({ name, type: "boolean" as const, required: false });

const FLEET_SPEC: BuildSpec = {
  slug: "shop-and-dvir-log",
  title: "Shop and DVIR Log",
  entities: [
    {
      name: "inspections",
      features: ["dvir_inspections"],
      fields: [
        text("unit", true),
        date("inspectedOn", true),
        text("driver"),
        text("defects"),
        bool("safeToOperate"),
      ],
    },
    {
      name: "maintenance",
      features: ["vehicle_maintenance"],
      fields: [
        text("unit", true),
        text("service", true),
        date("dueOn"),
        num("odometer"),
        bool("done"),
      ],
    },
    {
      name: "workOrders",
      features: ["work_orders"],
      fields: [
        text("unit", true),
        text("problem", true),
        text("technician"),
        num("costUsd"),
        bool("closed"),
      ],
    },
  ],
  custom: [],
};

export const OPPORTUNITIES: OpportunityDef[] = [
  define({
    key: "small-fleet-shop-dvir",
    name: "Small-fleet shop and DVIR log",
    audience: "business",
    categories: ["fleet_management"],
    concept:
      "Driver inspections, maintenance due dates and work orders for fleets too small for telematics suites.",
    problem:
      "Small fleets track inspections and repairs on paper, then cannot show them when audited.",
    requiredFeatures: [
      "dvir_inspections",
      "vehicle_maintenance",
      "work_orders",
      "reporting_analytics",
      "mobile_app",
    ],
    targetCustomers: [
      "Carriers with 5-50 power units",
      "Moving and storage firms",
      "Landscaping and snow fleets",
    ],
    industries: [
      "transportation",
      "logistics",
      "moving",
      "landscaping",
      "snow",
      "construction",
    ],
    painPoints: [
      "Paper inspection sheets go missing",
      "Missed service costs more than the service",
    ],
    internal: ["Herman Supply Chain Solutions"],
    served: ["transportation", "logistics", "moving"],
    related: ["HSCS consulting"],
    expertise: ["transportation and fleet operations"],
    days: [8, 14],
    run: 40,
    monthly: [
      ["Small fleet", 49],
      ["Up to 50 units", 99],
    ],
    setup: 0,
    position: "The simple shop log an owner-operator fleet will actually keep up.",
    message: "Every inspection and repair, ready when the auditor asks.",
    channels: [
      "HSCS consulting clients",
      "Agency email",
      "State trucking associations",
    ],
    criteria: "Carriers in the FMCSA census with 5-50 power units.",
    demo: "Log an inspection with a defect, open a work order from it, show the history for that truck.",
    partners: ["Repair shops serving small fleets"],
    buildSpec: FLEET_SPEC,
  }),
  define({
    key: "youth-team-hub",
    name: "Youth team hub (HomeHuddle for teams)",
    audience: "business",
    categories: ["sports_management"],
    concept:
      "Schedule, roster, attendance and team messages, built on HomeHuddle's family calendar.",
    problem: "Volunteer coaches run a season through group texts and spreadsheets.",
    requiredFeatures: [
      "scheduling",
      "roster_management",
      "attendance",
      "team_communication",
      "mobile_app",
    ],
    targetCustomers: ["Youth hockey and travel teams", "Small clubs"],
    industries: ["sports", "hockey", "athletic"],
    painPoints: ["Parents miss changes buried in group texts", "No single roster"],
    existingProduct: {
      name: "HomeHuddle / CoachesHuddle",
      paths: ["homehuddle:homehuddle/coacheshuddle.html"],
    },
    internal: ["Venuewise"],
    served: ["youth sports", "hockey", "athletic development"],
    related: ["HomeHuddle", "AthleteHuddle"],
    expertise: ["hockey"],
    days: [10, 20],
    run: 30,
    monthly: [
      ["Team", 19],
      ["Club", 79],
    ],
    position: "The team side of the calendar families already use.",
    message: "One schedule for coaches and families.",
    channels: ["HomeHuddle families", "Local hockey associations"],
    criteria: "Youth teams and clubs with more than one weekly event.",
    demo: "Change a practice time and show it arriving on a family calendar.",
  }),
  define({
    key: "rink-facility-booking",
    name: "Rink and facility booking",
    audience: "business",
    categories: ["sports_management"],
    concept: "Online booking and payment for ice time, fields and rooms.",
    problem: "Facilities take bookings by phone and lose unsold time.",
    requiredFeatures: [
      "facility_booking",
      "scheduling",
      "online_payments",
      "reporting_analytics",
    ],
    targetCustomers: ["Independent rinks", "Indoor sports facilities"],
    industries: ["facility", "rink", "sports", "hockey"],
    painPoints: ["Phone tag to book ice", "Unsold hours"],
    existingProduct: {
      name: "FacilityHuddle",
      paths: ["homehuddle:homehuddle/facilityhuddle.html"],
    },
    internal: ["Venuewise"],
    served: ["facility management", "hockey"],
    related: ["FacilityHuddle", "HomeHuddle"],
    expertise: ["hockey"],
    days: [20, 35],
    run: 60,
    external: ["payment processor"],
    setup: 500,
    monthly: [["Facility", 149]],
    position: "Booking built around how a small rink sells time.",
    message: "Sell the empty hour.",
    channels: ["Direct visits to local rinks", "Agency email"],
    criteria: "Independent rinks and indoor facilities without online booking.",
    demo: "Book an open ice slot and show the facility's day.",
  }),
  define({
    key: "home-service-booking",
    name: "Booking and reminders for home services",
    audience: "business",
    categories: ["appointment_scheduling"],
    concept:
      "A booking page, customer list and reminders for small home-service firms.",
    problem: "Owners miss calls while on the job and lose the work.",
    requiredFeatures: [
      "online_booking",
      "reminders_sms_email",
      "client_management",
      "calendar_sync",
    ],
    targetCustomers: ["Landscapers", "Snow removal firms", "Cleaners and handymen"],
    industries: ["home services", "landscaping", "snow", "cleaning"],
    painPoints: ["Missed calls become lost jobs", "No-shows"],
    served: ["home services", "landscaping", "snow removal"],
    related: ["Herman Legacy Digital websites"],
    days: [8, 14],
    run: 50,
    external: ["text message provider"],
    setup: 199,
    monthly: [
      ["Solo", 39],
      ["Crew", 79],
    ],
    position: "Booking that comes with the website, set up for you.",
    message: "Get booked while you are on the job.",
    channels: ["Website customers", "Agency email"],
    criteria: "Local service firms with no online booking on their site.",
    demo: "Book from a phone and show the reminder.",
  }),
  define({
    key: "ai-receptionist-booking",
    name: "AI receptionist with booking",
    audience: "business",
    categories: ["appointment_scheduling"],
    concept:
      "Answers missed calls and texts, books the appointment and hands off the rest.",
    problem: "Calls go unanswered after hours.",
    requiredFeatures: ["ai_receptionist", "online_booking", "reminders_sms_email"],
    targetCustomers: [
      "Salons and barbershops",
      "Dental and medical front desks",
      "Home services",
    ],
    industries: ["salon", "dental", "medical", "home services"],
    painPoints: ["Missed calls", "Front desk overload"],
    served: ["salons", "home services", "medical practices"],
    related: ["Herman Legacy Digital AI services"],
    days: [15, 30],
    run: 150,
    external: ["telephony provider", "AI model usage", "text message provider"],
    regulated: true,
    setup: 299,
    monthly: [["Receptionist", 149]],
    position: "Set up and watched by a local team, not a self-serve bot.",
    message: "Every call answered, day or night.",
    channels: ["Agency email", "Website customers"],
    criteria: "Appointment businesses with published hours and no after-hours answer.",
    demo: "Call the number and book.",
  }),
  define({
    key: "habit-accountability",
    name: "Goals, habits and accountability",
    audience: "consumer",
    categories: ["consumer_productivity"],
    subcategories: ["habit", "goal", "accountability", "motivation"],
    concept:
      "Set a goal, track the habit, and have one person who sees whether you did it.",
    problem: "People start goals and quit when nobody is watching.",
    requiredFeatures: [
      "goal_setting",
      "habit_tracking",
      "reminders",
      "progress_tracking",
      "web_app",
    ],
    targetCustomers: ["Adults working on a personal goal", "Parents and athletes"],
    industries: ["personal development", "athletic"],
    painPoints: [
      "Streaks break and the app is abandoned",
      "Good features sit behind a high subscription",
    ],
    served: ["athletic development"],
    related: ["AthleteHuddle"],
    days: [5, 7],
    run: 25,
    monthly: [["Member", 4.99]],
    position: "Accountability with a real person, at a low price.",
    message: "Goals stick when someone is watching.",
    channels: ["HomeHuddle families", "Short video", "Search"],
    criteria: "Adults searching for habit or accountability apps.",
    demo: "Set a goal, check in, show what the partner sees.",
    buildSpec: {
      slug: "goals-habits",
      title: "Goals and Habits",
      entities: [
        {
          name: "goals",
          features: ["goal_setting", "progress_tracking"],
          fields: [text("title", true), date("targetOn"), num("progressPercent")],
        },
        {
          name: "checkins",
          features: ["habit_tracking"],
          fields: [text("goalId", true), date("on", true), bool("done")],
        },
      ],
      custom: [],
    },
  }),
  define({
    key: "family-organizer",
    name: "Family organizer (HomeHuddle)",
    audience: "consumer",
    categories: ["consumer_productivity"],
    subcategories: ["family"],
    concept:
      "One family calendar fed by team schedules, with reminders and shared lists.",
    problem: "Family schedules live in several apps and someone misses a game.",
    requiredFeatures: [
      "family_accounts",
      "calendar",
      "reminders",
      "task_lists",
      "web_app",
    ],
    targetCustomers: ["Families with children in sports"],
    industries: ["family", "youth sports"],
    painPoints: ["Schedules scattered across team apps", "One parent carries it all"],
    existingProduct: {
      name: "HomeHuddle",
      paths: ["homehuddle:homehuddle/calendar.html"],
    },
    internal: ["Venuewise"],
    served: ["youth sports", "hockey"],
    related: ["HomeHuddle", "AthleteHuddle"],
    expertise: ["hockey"],
    days: [4, 7],
    run: 30,
    monthly: [
      ["Founder (first 100)", 4.99],
      ["Standard", 9.99],
    ],
    position: "Built by a sports family: team feeds in one family view.",
    message: "Every practice, every kid, one calendar.",
    channels: ["Local team parents", "Short video", "Referrals"],
    criteria: "Parents of children on two or more teams.",
    demo: "Add a team feed and show the whole family's week.",
  }),
  define({
    key: "athlete-progress",
    name: "Athlete development tracker",
    audience: "consumer",
    categories: ["consumer_wellbeing"],
    subcategories: ["athletic", "fitness"],
    concept: "A youth athlete's goals, training and progress, shared with the family.",
    problem: "Development is forgotten between seasons.",
    requiredFeatures: [
      "goal_setting",
      "progress_tracking",
      "workout_plans",
      "family_accounts",
      "web_app",
    ],
    targetCustomers: ["Parents of youth athletes"],
    industries: ["athletic", "hockey", "sports"],
    painPoints: ["No record of progress", "Training plans are generic"],
    existingProduct: {
      name: "AthleteHuddle",
      paths: ["homehuddle:homehuddle/athletehuddle.js"],
    },
    internal: ["Venuewise"],
    served: ["athletic development", "hockey"],
    related: ["AthleteHuddle", "HomeHuddle"],
    expertise: ["hockey"],
    days: [8, 14],
    run: 30,
    regulated: true,
    monthly: [["Athlete", 6.99]],
    position: "The athlete's own record, owned by the family.",
    message: "See the season's progress, not just the score.",
    channels: ["HomeHuddle families", "Local clubs"],
    criteria: "Families with an athlete on a travel team.",
    demo: "Log a skill goal and show three months of progress.",
  }),
  define({
    key: "guided-journal",
    name: "Guided journal",
    audience: "consumer",
    categories: ["consumer_productivity", "consumer_wellbeing"],
    subcategories: ["journal", "mindfulness"],
    concept: "Short daily prompts with mood tracking and private entries.",
    problem: "A blank page stops people journaling.",
    requiredFeatures: ["journaling", "mood_tracking", "reminders", "web_app"],
    targetCustomers: ["Adults building a reflection habit"],
    industries: ["personal development", "wellness"],
    painPoints: ["Blank page", "Privacy worries"],
    days: [5, 7],
    run: 20,
    regulated: true,
    monthly: [["Member", 3.99]],
    position: "Private, short and cheap.",
    message: "Three minutes a day.",
    channels: ["Search", "Short video"],
    criteria: "Adults searching for journal apps.",
    demo: "Answer today's prompt.",
  }),
  define({
    key: "savings-goals",
    name: "Savings goal tracker",
    audience: "consumer",
    categories: ["consumer_wellbeing"],
    subcategories: ["saving", "budget", "financial"],
    concept: "Name a goal, log what you set aside, watch it fill. No bank connection.",
    problem: "Budget apps ask for bank logins and do too much.",
    requiredFeatures: ["savings_goals", "progress_tracking", "reminders", "web_app"],
    targetCustomers: ["Families saving for a season or a trip"],
    industries: ["financial wellness"],
    painPoints: ["Will not share bank logins", "Too complex"],
    related: ["HomeHuddle"],
    days: [3, 5],
    run: 15,
    monthly: [["Member", 2.99]],
    position: "Savings goals without handing over a bank password.",
    message: "Watch the jar fill.",
    channels: ["HomeHuddle families", "Search"],
    criteria: "Families with a named savings target.",
    demo: "Create a tournament-trip goal and add a deposit.",
    buildSpec: {
      slug: "savings-goals",
      title: "Savings Goals",
      entities: [
        {
          name: "goals",
          features: ["savings_goals", "progress_tracking"],
          fields: [
            text("title", true),
            num("targetUsd"),
            num("savedUsd"),
            date("neededOn"),
          ],
        },
      ],
      custom: [],
    },
  }),
  define({
    key: "career-organizer",
    name: "Job search organizer with resume tailoring",
    audience: "consumer",
    categories: ["consumer_wellbeing"],
    subcategories: ["career"],
    concept:
      "Track applications and tailor a resume to each posting without inventing anything.",
    problem: "Tailoring each resume by hand is slow, and AI tools make things up.",
    requiredFeatures: [
      "document_generation",
      "progress_tracking",
      "goal_setting",
      "web_app",
    ],
    targetCustomers: ["Job seekers"],
    industries: ["career development", "workforce"],
    painPoints: ["Generic resumes get no replies", "Invented claims"],
    existingProduct: {
      name: "ATS Resume Optimizer",
      paths: ["packages/ats-resume/src/optimizer.ts"],
    },
    served: ["driver recruitment"],
    related: ["ATS Resume Optimizer"],
    expertise: ["hiring drivers"],
    days: [6, 12],
    run: 40,
    external: ["AI model usage"],
    regulated: true,
    monthly: [["Job seeker", 14]],
    position: "Tailoring you can defend in the interview.",
    message: "Every line traced to what you really did.",
    channels: ["Search", "Driver recruitment candidates"],
    criteria: "People actively applying.",
    demo: "Paste a posting and show the tailored resume with its sources.",
  }),
];

/** Exercises the whole lifecycle without touching anything real. */
export const TEST_FIXTURE: OpportunityDef = define({
  key: "test-fixture-shop-log",
  name: "TEST FIXTURE shop log",
  audience: "business",
  categories: ["fleet_management"],
  concept: "Nonproduction fixture used to prove the lifecycle works.",
  problem: "Test only.",
  requiredFeatures: ["dvir_inspections", "vehicle_maintenance", "work_orders"],
  targetCustomers: ["Test carriers"],
  industries: ["transportation"],
  painPoints: ["Test only"],
  served: ["transportation"],
  days: [1, 1],
  run: 1,
  monthly: [["Test plan", 10]],
  position: "Test only",
  message: "Test only",
  channels: ["none"],
  criteria: "Test companies only.",
  demo: "Test only",
  buildSpec: {
    ...FLEET_SPEC,
    slug: "test-fixture-shop-log",
    title: "TEST FIXTURE shop log",
  },
  nonproduction: true,
});
