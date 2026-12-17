import "server-only";
import crypto from "node:crypto";
import { ensureDealBank } from "@/lib/server/hindsight/banks";
import { getHindsightClient } from "@/lib/server/hindsight/client";
import { classifyHindsightError } from "@/lib/server/hindsight/errors";
import { recordActivityEvent } from "@/lib/server/repositories/activity.repository";
import { updateInteractionSyncState } from "@/lib/server/repositories/interactions.repository";
import {
  completeMemoryOperation,
  createMemoryOperation,
} from "@/lib/server/repositories/memory-operations.repository";
import type { Deal } from "@/types/deal";
import type { Interaction } from "@/types/interaction";

export function formatInteractionForHindsight(
  deal: Deal,
  interaction: Interaction,
): string {
  const sections: string[] = [
    `Sales Interaction Record — ${deal.company} (${deal.name})`,
    `Date: ${interaction.interactionDate}`,
    `Interaction Type: ${interaction.interactionType}`,
    `Primary Contact: ${interaction.contactName}`,
    `Deal Stage: ${deal.stage} | Deal Value: ${deal.currency} ${deal.value}`,
    "",
    `Meeting Notes:\n${interaction.meetingNotes}`,
  ];

  if (interaction.objections.trim()) {
    sections.push(`Objections Raised:\n${interaction.objections.trim()}`);
  }
  if (interaction.pricingRequirements.trim()) {
    sections.push(
      `Pricing & Budget Constraints:\n${interaction.pricingRequirements.trim()}`,
    );
  }
  if (interaction.competitors.trim()) {
    sections.push(`Competitors Mentioned:\n${interaction.competitors.trim()}`);
  }
  if (interaction.stakeholderInfo.trim()) {
    sections.push(`Stakeholder & Decision Dynamics:\n${interaction.stakeholderInfo.trim()}`);
  }
  if (interaction.commitments.trim()) {
    sections.push(`Commitments & Promises Made:\n${interaction.commitments.trim()}`);
  }
  if (interaction.outcome.trim()) {
    sections.push(`Interaction Outcome:\n${interaction.outcome.trim()}`);
  }
  if (interaction.nextAction.trim()) {
    sections.push(
      `Next Action: ${interaction.nextAction.trim()}${
        interaction.followUpDate ? ` (Due: ${interaction.followUpDate})` : ""
      }`,
    );
  }

  return sections.join("\n\n");
}

export async function retainInteractionMemory(
  deal: Deal,
  interaction: Interaction,
): Promise<{
  operationId: string;
  bankId: string;
  itemsCount: number;
  hindsightOperationId: string | null;
}> {
  if (interaction.memorySyncStatus === "synced" && interaction.hindsightDocumentId) {
    return {
      operationId: "already-synced",
      bankId: deal.hindsightBankId,
      itemsCount: 1,
      hindsightOperationId: null,
    };
  }

  const operationId = crypto.randomUUID();
  const op = createMemoryOperation({
    id: operationId,
    dealId: deal.id,
    bankId: deal.hindsightBankId,
    interactionId: interaction.id,
    operationType: "retain",
    querySummary: `Retain ${interaction.interactionType} (${interaction.interactionDate}) with ${interaction.contactName}`,
    status: "processing",
  });

  updateInteractionSyncState(interaction.id, {
    memorySyncStatus: "processing",
    lastSyncError: null,
  });

  try {
    await ensureDealBank(deal);

    const client = getHindsightClient();
    const content = formatInteractionForHindsight(deal, interaction);

    const result = await client.retain(deal.hindsightBankId, content, {
      timestamp: interaction.interactionDate,
      context: `DealPulse ${interaction.interactionType} for ${deal.company} (${deal.name})`,
      documentId: interaction.id,
      operationId,
      updateMode: "replace",
      metadata: {
        deal_id: deal.id,
        interaction_id: interaction.id,
        interaction_type: interaction.interactionType,
        company: deal.company,
        source: "dealpulse",
      },
      tags: [`deal:${deal.id}`, `type:${interaction.interactionType}`],
    });

    if (!result.success) {
      throw new Error("Hindsight retain endpoint did not confirm success.");
    }

    const syncedAt = new Date().toISOString();
    updateInteractionSyncState(interaction.id, {
      memorySyncStatus: "synced",
      hindsightDocumentId: interaction.id,
      lastSyncError: null,
      syncedAt,
    });

    completeMemoryOperation(op.id, {
      status: "succeeded",
      resultMetadata: {
        bankId: result.bank_id ?? deal.hindsightBankId,
        itemsCount: result.items_count,
        async: result.async,
        hindsightOperationId: result.operation_id ?? null,
        usage: result.usage ?? null,
      },
    });

    recordActivityEvent({
      dealId: deal.id,
      eventType: "memory_retained",
      title: `Retained ${interaction.interactionType.replace(/_/g, " ")} in Hindsight`,
      detail: `Bank ${deal.hindsightBankId} • ${result.items_count} item(s) confirmed`,
      status: "success",
      source: "hindsight",
    });

    return {
      operationId: op.id,
      bankId: result.bank_id ?? deal.hindsightBankId,
      itemsCount: result.items_count,
      hindsightOperationId: result.operation_id ?? null,
    };
  } catch (err) {
    const classified = classifyHindsightError("retain", err);
    const nextSyncStatus = classified.retryable ? "retry_required" : "failed";

    updateInteractionSyncState(interaction.id, {
      memorySyncStatus: nextSyncStatus,
      lastSyncError: classified.message,
    });

    completeMemoryOperation(op.id, {
      status: classified.retryable ? "retry_required" : "failed",
      errorMessage: classified.message,
    });

    recordActivityEvent({
      dealId: deal.id,
      eventType: "memory_retain_failed",
      title: "Hindsight retain failed",
      detail: classified.message,
      status: "error",
      source: "hindsight",
    });

    throw classified;
  }
}
