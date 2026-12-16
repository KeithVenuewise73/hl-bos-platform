/** Pipeline vocabularies, exactly as specified (sections 11 and 12). */
export const APPLICATION_STAGES = [
  "discovered",
  "under_review",
  "qualified",
  "interested",
  "application_preparing",
  "application_submitted",
  "assessment_invited",
  "assessment_scheduled",
  "assessment_completed",
  "interview_invited",
  "interview_scheduled",
  "interview_completed",
  "awaiting_response",
  "offer_received",
  "negotiating",
  "offer_accepted",
  "active",
  "completed",
  "not_selected",
  "declined",
  "withdrawn",
  "expired",
  "archived",
] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const CONSULTING_STAGES = [
  "opportunity_discovered",
  "recruiter_outreach_received",
  "initial_response_sent",
  "rate_proposed",
  "rate_accepted",
  "screening_questions_received",
  "screening_submitted",
  "client_review",
  "client_approved",
  "consultation_scheduled",
  "consultation_completed",
  "payment_pending",
  "payment_received",
  "closed",
  "not_selected",
] as const;
export type ConsultingStage = (typeof CONSULTING_STAGES)[number];

export const OPPORTUNITY_CATEGORIES = [
  "ai_expert_contract",
  "expert_network",
  "employment",
  "independent_consulting",
  "driver_recruitment",
  "healthcare_admin",
  "education",
  "virtual_assistance",
  "business_ops_support",
  "other",
] as const;
export type OpportunityCategory = (typeof OPPORTUNITY_CATEGORIES)[number];
