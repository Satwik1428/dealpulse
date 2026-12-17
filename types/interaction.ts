export const INTERACTION_TYPES = [
  "discovery_call",
  "pricing_call",
  "security_review",
  "executive_sync",
  "email_thread",
  "proposal_review",
  "demo",
] as const;

export type InteractionType = (typeof INTERACTION_TYPES)[number];

export const MEMORY_SYNC_STATUSES = [
  "unsynced",
  "pending",
  "processing",
  "synced",
  "failed",
  "retry_required",
] as const;

export type MemorySyncStatus = (typeof MEMORY_SYNC_STATUSES)[number];

export interface Interaction {
  id: string;
  dealId: string;
  contactName: string;
  interactionType: InteractionType;
  interactionDate: string;
  meetingNotes: string;
  objections: string;
  competitors: string;
  pricingRequirements: string;
  stakeholderInfo: string;
  commitments: string;
  outcome: string;
  nextAction: string;
  followUpDate: string | null;
  memorySyncStatus: MemorySyncStatus;
  hindsightDocumentId: string | null;
  lastSyncError: string | null;
  syncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InteractionWithDeal extends Interaction {
  dealName: string;
  company: string;
  hindsightBankId: string;
}
