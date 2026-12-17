import type { DealStage, DealStatus, StakeholderInfluence } from "@/types/deal";
import type { InteractionType, MemorySyncStatus } from "@/types/interaction";
import type { IntelligenceToolType } from "@/types/memory";

export function formatCurrency(value: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency.toUpperCase()} ${value.toLocaleString("en-US")}`;
  }
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export const STAGE_LABELS: Record<DealStage, string> = {
  discovery: "Discovery",
  qualification: "Qualification",
  proposal: "Proposal",
  negotiation: "Negotiation",
  security_review: "Security Review",
  closed_won: "Closed Won",
  closed_lost: "Closed Lost",
};

export const STATUS_LABELS: Record<DealStatus, string> = {
  active: "Active",
  at_risk: "At Risk",
  stalled: "Stalled",
  won: "Won",
  lost: "Lost",
};

export const INTERACTION_TYPE_LABELS: Record<InteractionType, string> = {
  discovery_call: "Discovery Call",
  pricing_call: "Pricing Discussion",
  security_review: "Security Review",
  executive_sync: "Executive Sync",
  email_thread: "Email Thread",
  proposal_review: "Proposal Review",
  demo: "Product Demo",
};

export const SYNC_STATUS_LABELS: Record<MemorySyncStatus, string> = {
  unsynced: "Not Retained",
  pending: "Queued",
  processing: "Retaining…",
  synced: "Retained in Hindsight",
  failed: "Retain Failed",
  retry_required: "Retry Required",
};

export const INFLUENCE_LABELS: Record<StakeholderInfluence, string> = {
  champion: "Champion",
  decision_maker: "Decision Maker",
  blocker: "Gatekeeper / Blocker",
  evaluator: "Technical Evaluator",
  medium: "Stakeholder",
};

export const TOOL_LABELS: Record<IntelligenceToolType, string> = {
  before_after: "Before vs After Comparison",
  deal_briefing: "Deal Briefing",
  objection_analysis: "Objection Analysis",
  follow_up: "Follow-up Generator",
  competitor_intel: "Competitor Intelligence",
  next_best_action: "Next Best Action",
};

export function slugifyBankSegment(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
