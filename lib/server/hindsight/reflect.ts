import "server-only";
import {
  cleanupEphemeralBaselineBank,
  createEphemeralBaselineBank,
  ensureDealBank,
} from "@/lib/server/hindsight/banks";
import { getHindsightClient } from "@/lib/server/hindsight/client";
import { classifyHindsightError } from "@/lib/server/hindsight/errors";
import { recordActivityEvent } from "@/lib/server/repositories/activity.repository";
import {
  completeMemoryOperation,
  createMemoryOperation,
} from "@/lib/server/repositories/memory-operations.repository";
import type { Deal } from "@/types/deal";
import type { ReflectExecutionResult } from "@/types/memory";

export async function reflectWithDealMemory(
  deal: Deal,
  query: string,
  options?: {
    context?: string;
    budget?: "low" | "mid" | "high";
    skipBankVerify?: boolean;
  },
): Promise<ReflectExecutionResult> {
  const started = Date.now();
  const op = createMemoryOperation({
    dealId: deal.id,
    bankId: deal.hindsightBankId,
    operationType: "reflect",
    querySummary: query.slice(0, 220),
    status: "processing",
  });

  try {
    if (!options?.skipBankVerify) {
      await ensureDealBank(deal);
    }

    const client = getHindsightClient();
    const response = await client.reflect(deal.hindsightBankId, query, {
      context: options?.context,
      budget: options?.budget ?? "mid",
      includeFacts: true,
    });

    const basedOnFacts = (response.based_on?.memories ?? []).map((fact) => ({
      id: fact.id ?? null,
      text: fact.text,
      type: fact.type ?? null,
      context: fact.context ?? null,
      documentId: fact.document_id ?? null,
      occurredStart: fact.occurred_start ?? null,
    }));

    const usage = response.usage
      ? {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          totalTokens: response.usage.total_tokens,
        }
      : null;

    const durationMs = Date.now() - started;

    completeMemoryOperation(op.id, {
      status: "succeeded",
      resultMetadata: {
        bankId: deal.hindsightBankId,
        basedOnCount: basedOnFacts.length,
        usage,
        durationMs,
      },
    });

    recordActivityEvent({
      dealId: deal.id,
      eventType: "memory_reflected",
      title: "Hindsight reflect completed",
      detail: `Grounded in ${basedOnFacts.length} memory citation(s)`,
      status: "success",
      source: "hindsight",
    });

    return {
      operationId: op.id,
      bankId: deal.hindsightBankId,
      query,
      text: response.text,
      basedOnFacts,
      usage,
      durationMs,
    };
  } catch (err) {
    const classified = classifyHindsightError("reflect", err);

    completeMemoryOperation(op.id, {
      status: classified.retryable ? "retry_required" : "failed",
      errorMessage: classified.message,
    });

    recordActivityEvent({
      dealId: deal.id,
      eventType: "memory_reflect_failed",
      title: "Hindsight reflect failed",
      detail: classified.message,
      status: "error",
      source: "hindsight",
    });

    throw classified;
  }
}

export async function reflectStatelessBaseline(
  deal: Deal,
  currentInteractionOnlyContext: string,
  query: string,
): Promise<ReflectExecutionResult> {
  const started = Date.now();
  const baselineBankId = await createEphemeralBaselineBank(deal);

  const op = createMemoryOperation({
    dealId: deal.id,
    bankId: baselineBankId,
    operationType: "baseline_reflect",
    querySummary: `Stateless baseline (no history): ${query.slice(0, 180)}`,
    status: "processing",
  });

  try {
    const client = getHindsightClient();
    const response = await client.reflect(baselineBankId, query, {
      context: currentInteractionOnlyContext,
      budget: "mid",
      includeFacts: true,
    });

    const durationMs = Date.now() - started;
    const usage = response.usage
      ? {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          totalTokens: response.usage.total_tokens,
        }
      : null;

    completeMemoryOperation(op.id, {
      status: "succeeded",
      resultMetadata: {
        bankId: baselineBankId,
        isolatedStateless: true,
        usage,
        durationMs,
      },
    });

    return {
      operationId: op.id,
      bankId: baselineBankId,
      query,
      text: response.text,
      basedOnFacts: [],
      usage,
      durationMs,
    };
  } catch (err) {
    const classified = classifyHindsightError("reflect", err);
    completeMemoryOperation(op.id, {
      status: classified.retryable ? "retry_required" : "failed",
      errorMessage: classified.message,
    });
    throw classified;
  } finally {
    await cleanupEphemeralBaselineBank(baselineBankId);
  }
}
