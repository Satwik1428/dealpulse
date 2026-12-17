import {
  getDealById,
  getInteractionById,
  listInteractionsForDeal,
  saveRecommendation,
} from "@/lib/database/queries";
import {
  buildComparisonQuery,
  buildRecallQueryForComparison,
  buildToolQueries,
  formatSingleInteractionContext,
} from "@/lib/agent/prompts";
import { recallDealMemories } from "@/lib/hindsight/recall";
import {
  reflectStatelessBaseline,
  reflectWithDealMemory,
} from "@/lib/hindsight/reflect";
import type { DealWithStats } from "@/types/deal";
import type { Interaction } from "@/types/interaction";
import type {
  IntelligenceToolType,
  RecalledEntity,
  RecalledMemoryItem,
} from "@/types/memory";

export interface HistoricalSignalComparison {
  fact: string;
  documentId: string | null;
  presentInStateless: boolean;
  presentInMemory: boolean;
}

export interface BeforeAfterComparisonResult {
  deal: DealWithStats;
  currentInteraction: Interaction;
  historicalInteractionsCount: number;
  syncedHistoryCount: number;
  query: string;
  stateless: {
    bankId: string;
    operationId: string;
    text: string;
    durationMs: number;
    contextUsed: string;
  };
  withMemory: {
    bankId: string;
    operationId: string;
    text: string;
    durationMs: number;
    basedOnCount: number;
  };
  recall: {
    operationId: string;
    memories: RecalledMemoryItem[];
    entities: RecalledEntity[];
    durationMs: number;
  };
  signalComparison: HistoricalSignalComparison[];
  recommendationId: string;
}

function extractSalientTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$%.\s-]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 5 || /\d/.test(token));
}

function textCoversFact(responseText: string, factText: string): boolean {
  const normalizedResponse = responseText.toLowerCase();
  const tokens = Array.from(new Set(extractSalientTokens(factText))).slice(0, 12);
  if (tokens.length === 0) return false;
  const matched = tokens.filter((token) => normalizedResponse.includes(token));
  return matched.length >= Math.min(2, tokens.length);
}

export async function runBeforeAfterComparison(params: {
  dealId: string;
  interactionId?: string;
  question?: string;
}): Promise<BeforeAfterComparisonResult> {
  const deal = getDealById(params.dealId);
  if (!deal) {
    throw new Error(`Deal not found: ${params.dealId}`);
  }

  const interactions = listInteractionsForDeal(deal.id);
  if (interactions.length === 0) {
    throw new Error(
      `No interactions recorded for ${deal.company} yet. Log an interaction first to run a comparison.`,
    );
  }

  // listInteractionsForDeal returns newest first
  const currentInteraction = params.interactionId
    ? getInteractionById(params.interactionId) ?? interactions[0]
    : interactions[0];

  const singleInteractionContext = formatSingleInteractionContext(
    deal,
    currentInteraction,
  );
  const query = buildComparisonQuery(deal, currentInteraction, params.question);
  const recallQuery = buildRecallQueryForComparison(deal);

  // Run recall on the real deal bank, plus parallel reflect on:
  // LEFT: Isolated ephemeral baseline bank with ONLY current interaction context
  // RIGHT: Persistent deal bank with all retained history + current interaction context
  const [recallResult, statelessResult, memoryResult] = await Promise.all([
    recallDealMemories(deal, recallQuery, { budget: "high", maxTokens: 3000 }),
    reflectStatelessBaseline(deal, singleInteractionContext, query),
    reflectWithDealMemory(deal, query, {
      context: `Latest interaction just received:\n${singleInteractionContext}`,
      budget: "high",
    }),
  ]);

  const evidenceFacts =
    recallResult.memories.length > 0
      ? recallResult.memories
      : memoryResult.basedOnFacts.map((f, idx) => ({
          id: f.id ?? `based-on-${idx}`,
          text: f.text,
          type: f.type,
          context: f.context,
          entities: [],
          occurredStart: f.occurredStart,
          mentionedAt: null,
          documentId: f.documentId,
          tags: [],
          score: null,
        }));

  const signalComparison: HistoricalSignalComparison[] = evidenceFacts
    .slice(0, 8)
    .map((item) => ({
      fact: item.text,
      documentId: item.documentId,
      presentInStateless: textCoversFact(statelessResult.text, item.text),
      presentInMemory: textCoversFact(memoryResult.text, item.text),
    }));

  const saved = saveRecommendation({
    dealId: deal.id,
    interactionId: currentInteraction.id,
    toolType: "before_after",
    promptQuery: query,
    statelessResponse: statelessResult.text,
    memoryResponse: memoryResult.text,
    recalledEvidence: evidenceFacts,
    memoryOperationId: memoryResult.operationId,
  });

  return {
    deal,
    currentInteraction,
    historicalInteractionsCount: interactions.length,
    syncedHistoryCount: interactions.filter((i) => i.memorySyncStatus === "synced").length,
    query,
    stateless: {
      bankId: statelessResult.bankId,
      operationId: statelessResult.operationId,
      text: statelessResult.text,
      durationMs: statelessResult.durationMs,
      contextUsed: singleInteractionContext,
    },
    withMemory: {
      bankId: memoryResult.bankId,
      operationId: memoryResult.operationId,
      text: memoryResult.text,
      durationMs: memoryResult.durationMs,
      basedOnCount: memoryResult.basedOnFacts.length,
    },
    recall: {
      operationId: recallResult.operationId,
      memories: evidenceFacts,
      entities: recallResult.entities,
      durationMs: recallResult.durationMs,
    },
    signalComparison,
    recommendationId: saved.id,
  };
}

export async function runSalesIntelligenceTool(params: {
  dealId: string;
  toolType: Exclude<IntelligenceToolType, "before_after">;
  focusQuery?: string;
}) {
  const deal = getDealById(params.dealId);
  if (!deal) {
    throw new Error(`Deal not found: ${params.dealId}`);
  }

  const interactions = listInteractionsForDeal(deal.id);
  const latestInteraction = interactions[0] ?? null;
  const { recallQuery, reflectQuery } = buildToolQueries(
    deal,
    params.toolType,
    params.focusQuery,
  );

  const [recallResult, reflectResult] = await Promise.all([
    recallDealMemories(deal, recallQuery, { budget: "mid", maxTokens: 2048 }),
    reflectWithDealMemory(deal, reflectQuery, {
      context: latestInteraction
        ? `Latest interaction context:\n${formatSingleInteractionContext(deal, latestInteraction)}`
        : `Deal summary: ${deal.summary || deal.name}`,
      budget: "mid",
    }),
  ]);

  const evidence =
    recallResult.memories.length > 0
      ? recallResult.memories
      : reflectResult.basedOnFacts.map((f, idx) => ({
          id: f.id ?? `based-on-${idx}`,
          text: f.text,
          type: f.type,
          context: f.context,
          entities: [],
          occurredStart: f.occurredStart,
          mentionedAt: null,
          documentId: f.documentId,
          tags: [],
          score: null,
        }));

  const saved = saveRecommendation({
    dealId: deal.id,
    interactionId: latestInteraction?.id ?? null,
    toolType: params.toolType,
    promptQuery: reflectQuery,
    memoryResponse: reflectResult.text,
    recalledEvidence: evidence,
    memoryOperationId: reflectResult.operationId,
  });

  return {
    recommendationId: saved.id,
    deal,
    toolType: params.toolType,
    hasHistory: evidence.length > 0,
    noHistoryNotice:
      evidence.length === 0
        ? "No prior retained memories were found in this deal's Hindsight bank. This output reflects only current deal metadata and the latest interaction."
        : null,
    answer: reflectResult.text,
    basedOnFacts: reflectResult.basedOnFacts,
    recalledMemories: evidence,
    entities: recallResult.entities,
    operations: {
      recallOperationId: recallResult.operationId,
      reflectOperationId: reflectResult.operationId,
    },
    usage: reflectResult.usage,
  };
}
