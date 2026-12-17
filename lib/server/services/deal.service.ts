import "server-only";
import { hasHindsightCredentials } from "@/lib/server/hindsight/client";
import { ensureDealBank } from "@/lib/server/hindsight/banks";
import { listActivityEvents } from "@/lib/server/repositories/activity.repository";
import {
  createDeal as createDealRepo,
  createStakeholder as createStakeholderRepo,
  getDealById,
  listDealsWithStats,
  listStakeholdersForDeal,
  updateDeal as updateDealRepo,
} from "@/lib/server/repositories/deals.repository";
import {
  listInteractionsForDeal,
  listRecentInteractions,
} from "@/lib/server/repositories/interactions.repository";
import {
  listMemoryOperations,
  listRecommendationsForDeal,
} from "@/lib/server/repositories/memory-operations.repository";
import type { DealStage, DealStatus, StakeholderInfluence } from "@/types/deal";

export function listDeals(filters?: {
  search?: string;
  stage?: string;
  status?: string;
}) {
  return listDealsWithStats(filters);
}

export function getDealWorkspaceData(dealId: string) {
  const deal = getDealById(dealId);
  if (!deal) return null;

  return {
    deal,
    stakeholders: listStakeholdersForDeal(dealId),
    interactions: listInteractionsForDeal(dealId),
    memoryOperations: listMemoryOperations({ dealId, limit: 30 }),
    recommendations: listRecommendationsForDeal(dealId, 15),
    activity: listActivityEvents({ dealId, limit: 30 }),
  };
}

export async function createDealWithBankVerification(input: {
  name: string;
  company: string;
  stage?: DealStage;
  status?: DealStatus;
  value: number;
  currency?: string;
  primaryContactName: string;
  primaryContactEmail?: string;
  primaryContactRole?: string;
  nextAction?: string;
  nextActionDue?: string | null;
  summary?: string;
}) {
  const deal = createDealRepo(input);

  let bankVerification: { verified: boolean; error: string | null } = {
    verified: false,
    error: null,
  };

  if (hasHindsightCredentials()) {
    try {
      await ensureDealBank(deal);
      bankVerification = { verified: true, error: null };
    } catch (bankErr) {
      bankVerification = {
        verified: false,
        error:
          bankErr instanceof Error
            ? bankErr.message
            : "Could not verify Hindsight bank right now.",
      };
    }
  }

  return { deal, bankVerification };
}

export function updateDealDetails(
  dealId: string,
  patch: Partial<{
    name: string;
    company: string;
    stage: DealStage;
    status: DealStatus;
    value: number;
    currency: string;
    primaryContactName: string;
    primaryContactEmail: string;
    primaryContactRole: string;
    nextAction: string;
    nextActionDue: string | null;
    summary: string;
  }>,
) {
  return updateDealRepo(dealId, patch);
}

export function addDealStakeholder(input: {
  dealId: string;
  name: string;
  role: string;
  email?: string;
  influence?: StakeholderInfluence;
  notes?: string;
}) {
  const deal = getDealById(input.dealId);
  if (!deal) return null;
  return createStakeholderRepo(input);
}

export function getDashboardSnapshot() {
  const deals = listDealsWithStats();
  const recentInteractions = listRecentInteractions(8);
  const recentMemoryOps = listMemoryOperations({ limit: 10 });
  const recentActivity = listActivityEvents({ limit: 12 });

  const activeDeals = deals.filter((d) => d.status !== "won" && d.status !== "lost");
  const dealsAtRisk = deals.filter(
    (d) =>
      d.status === "at_risk" ||
      d.status === "stalled" ||
      d.failedOperationCount > 0 ||
      d.unsyncedInteractionCount > 0,
  );
  const pendingFollowUps = deals
    .filter(
      (d) =>
        d.nextAction.trim().length > 0 && d.status !== "won" && d.status !== "lost",
    )
    .map((d) => ({
      dealId: d.id,
      dealName: d.name,
      company: d.company,
      nextAction: d.nextAction,
      nextActionDue: d.nextActionDue,
      status: d.status,
      unsyncedCount: d.unsyncedInteractionCount,
    }));

  const totalInteractions = deals.reduce((acc, d) => acc + d.interactionCount, 0);
  const retainedInteractions = deals.reduce(
    (acc, d) => acc + d.syncedInteractionCount,
    0,
  );
  const pipelineValue = activeDeals.reduce((acc, d) => acc + d.value, 0);

  return {
    metrics: {
      totalDeals: deals.length,
      activeDeals: activeDeals.length,
      dealsRequiringAttention: dealsAtRisk.length,
      pendingFollowUps: pendingFollowUps.length,
      totalInteractions,
      retainedInteractions,
      pipelineValue,
      hasIllustrativeData: deals.some((d) => d.isIllustrative),
    },
    deals,
    dealsAtRisk,
    pendingFollowUps,
    recentInteractions,
    recentMemoryOps,
    recentActivity,
  };
}
