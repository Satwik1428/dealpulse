import "server-only";
import { recallDealMemories } from "@/lib/server/hindsight/recall";
import { getDealById } from "@/lib/server/repositories/deals.repository";
import { listInteractionsForDeal } from "@/lib/server/repositories/interactions.repository";
import { listMemoryOperations } from "@/lib/server/repositories/memory-operations.repository";

export async function executeManualRecall(params: {
  dealId: string;
  query: string;
  budget?: "low" | "mid" | "high";
  maxTokens?: number;
}) {
  const deal = getDealById(params.dealId);
  if (!deal) {
    return null;
  }

  const result = await recallDealMemories(deal, params.query, {
    budget: params.budget ?? "mid",
    maxTokens: params.maxTokens ?? 2048,
  });

  return {
    dealId: deal.id,
    dealName: deal.name,
    company: deal.company,
    ...result,
  };
}

export function getMemoryInspectorSnapshot(dealId?: string, limit = 40) {
  const operations = listMemoryOperations({ dealId, limit });
  if (!dealId) {
    return { operations, deal: null, interactions: [] };
  }
  const deal = getDealById(dealId);
  const interactions = deal ? listInteractionsForDeal(dealId) : [];
  return { operations, deal, interactions };
}
