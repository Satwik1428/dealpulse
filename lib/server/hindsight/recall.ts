import "server-only";
import { ensureDealBank } from "@/lib/server/hindsight/banks";
import { getHindsightClient } from "@/lib/server/hindsight/client";
import { classifyHindsightError } from "@/lib/server/hindsight/errors";
import { recordActivityEvent } from "@/lib/server/repositories/activity.repository";
import {
  completeMemoryOperation,
  createMemoryOperation,
} from "@/lib/server/repositories/memory-operations.repository";
import type { Deal } from "@/types/deal";
import type {
  RecallExecutionResult,
  RecalledEntity,
  RecalledMemoryItem,
} from "@/types/memory";

export async function recallDealMemories(
  deal: Deal,
  query: string,
  options?: {
    budget?: "low" | "mid" | "high";
    maxTokens?: number;
    skipBankVerify?: boolean;
  },
): Promise<RecallExecutionResult> {
  const started = Date.now();
  const op = createMemoryOperation({
    dealId: deal.id,
    bankId: deal.hindsightBankId,
    operationType: "recall",
    querySummary: query.slice(0, 220),
    status: "processing",
  });

  try {
    if (!options?.skipBankVerify) {
      await ensureDealBank(deal);
    }

    const client = getHindsightClient();
    const response = await client.recall(deal.hindsightBankId, query, {
      budget: options?.budget ?? "mid",
      maxTokens: options?.maxTokens ?? 2048,
      includeEntities: true,
      includeSourceFacts: true,
    });

    const memories: RecalledMemoryItem[] = (response.results ?? []).map((item) => ({
      id: item.id,
      text: item.text,
      type: item.type ?? null,
      context: item.context ?? null,
      entities: Array.isArray(item.entities) ? item.entities : [],
      occurredStart: item.occurred_start ?? null,
      mentionedAt: item.mentioned_at ?? null,
      documentId: item.document_id ?? null,
      tags: Array.isArray(item.tags) ? item.tags : [],
      score: item.scores?.final ?? null,
    }));

    const entities: RecalledEntity[] = Object.values(response.entities ?? {}).map(
      (entity) => ({
        entityId: entity.entity_id,
        canonicalName: entity.canonical_name,
        observations: (entity.observations ?? []).map((obs) => obs.text),
      }),
    );

    const durationMs = Date.now() - started;

    completeMemoryOperation(op.id, {
      status: "succeeded",
      resultMetadata: {
        bankId: deal.hindsightBankId,
        resultsCount: memories.length,
        entitiesCount: entities.length,
        durationMs,
      },
    });

    recordActivityEvent({
      dealId: deal.id,
      eventType: "memory_recalled",
      title: `Recalled ${memories.length} memory fact(s) from Hindsight`,
      detail: `Query: "${query.slice(0, 120)}"`,
      status: "success",
      source: "hindsight",
    });

    return {
      operationId: op.id,
      bankId: deal.hindsightBankId,
      query,
      memories,
      entities,
      durationMs,
    };
  } catch (err) {
    const classified = classifyHindsightError("recall", err);

    completeMemoryOperation(op.id, {
      status: classified.retryable ? "retry_required" : "failed",
      errorMessage: classified.message,
    });

    recordActivityEvent({
      dealId: deal.id,
      eventType: "memory_recall_failed",
      title: "Hindsight recall failed",
      detail: classified.message,
      status: "error",
      source: "hindsight",
    });

    throw classified;
  }
}
