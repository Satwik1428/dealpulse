export const DEAL_STAGES = [
  "discovery",
  "qualification",
  "proposal",
  "negotiation",
  "security_review",
  "closed_won",
  "closed_lost",
] as const;

export type DealStage = (typeof DEAL_STAGES)[number];

export const DEAL_STATUSES = [
  "active",
  "at_risk",
  "stalled",
  "won",
  "lost",
] as const;

export type DealStatus = (typeof DEAL_STATUSES)[number];

export const STAKEHOLDER_INFLUENCES = [
  "champion",
  "decision_maker",
  "blocker",
  "evaluator",
  "medium",
] as const;

export type StakeholderInfluence = (typeof STAKEHOLDER_INFLUENCES)[number];

export interface Stakeholder {
  id: string;
  dealId: string;
  name: string;
  role: string;
  email: string;
  influence: StakeholderInfluence;
  notes: string;
  createdAt: string;
}

export interface Deal {
  id: string;
  name: string;
  company: string;
  stage: DealStage;
  status: DealStatus;
  value: number;
  currency: string;
  primaryContactName: string;
  primaryContactEmail: string;
  primaryContactRole: string;
  hindsightBankId: string;
  bankVerified: boolean;
  nextAction: string;
  nextActionDue: string | null;
  summary: string;
  isIllustrative: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DealWithStats extends Deal {
  interactionCount: number;
  syncedInteractionCount: number;
  unsyncedInteractionCount: number;
  lastInteractionDate: string | null;
  lastRetainAt: string | null;
  lastRecallAt: string | null;
  failedOperationCount: number;
}
