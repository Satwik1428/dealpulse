import "server-only";
import crypto from "node:crypto";
import { getDb } from "@/lib/server/db/sqlite";
import { recordActivityEvent } from "@/lib/server/repositories/activity.repository";
import type {
  IntelligenceToolType,
  MemoryOperation,
  MemoryOperationStatus,
  MemoryOperationType,
  RecalledMemoryItem,
  RecommendationRecord,
} from "@/types/memory";

function nowIso(): string {
  return new Date().toISOString();
}

function mapMemoryOperationRow(row: Record<string, unknown>): MemoryOperation {
  let metadata: Record<string, unknown> | null = null;
  if (typeof row.result_metadata === "string" && row.result_metadata.length > 0) {
    try {
      metadata = JSON.parse(row.result_metadata) as Record<string, unknown>;
    } catch {
      metadata = null;
    }
  }
  return {
    id: String(row.id),
    dealId: String(row.deal_id),
    bankId: String(row.bank_id),
    interactionId: row.interaction_id ? String(row.interaction_id) : null,
    operationType: String(row.operation_type) as MemoryOperationType,
    querySummary: String(row.query_summary),
    status: String(row.status) as MemoryOperationStatus,
    startedAt: String(row.started_at),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    errorMessage: row.error_message ? String(row.error_message) : null,
    resultMetadata: metadata,
  };
}

function mapRecommendationRow(row: Record<string, unknown>): RecommendationRecord {
  let evidence: RecalledMemoryItem[] = [];
  if (typeof row.recalled_evidence === "string" && row.recalled_evidence.length > 0) {
    try {
      evidence = JSON.parse(row.recalled_evidence) as RecalledMemoryItem[];
    } catch {
      evidence = [];
    }
  }
  return {
    id: String(row.id),
    dealId: String(row.deal_id),
    interactionId: row.interaction_id ? String(row.interaction_id) : null,
    toolType: String(row.tool_type) as IntelligenceToolType,
    promptQuery: String(row.prompt_query),
    statelessResponse: row.stateless_response ? String(row.stateless_response) : null,
    memoryResponse: String(row.memory_response),
    recalledEvidence: evidence,
    memoryOperationId: row.memory_operation_id ? String(row.memory_operation_id) : null,
    createdAt: String(row.created_at),
  };
}

export function createMemoryOperation(input: {
  id?: string;
  dealId: string;
  bankId: string;
  interactionId?: string | null;
  operationType: MemoryOperationType;
  querySummary: string;
  status?: MemoryOperationStatus;
}): MemoryOperation {
  const db = getDb();
  const id = input.id ?? crypto.randomUUID();
  const ts = nowIso();

  db.prepare(
    `
    INSERT INTO memory_operations (
      id, deal_id, bank_id, interaction_id, operation_type, query_summary, status, started_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    input.dealId,
    input.bankId,
    input.interactionId ?? null,
    input.operationType,
    input.querySummary,
    input.status ?? "processing",
    ts,
  );

  const row = db
    .prepare("SELECT * FROM memory_operations WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapMemoryOperationRow(row);
}

export function completeMemoryOperation(
  operationId: string,
  update: {
    status: MemoryOperationStatus;
    errorMessage?: string | null;
    resultMetadata?: Record<string, unknown> | null;
  },
): MemoryOperation | null {
  const db = getDb();
  db.prepare(
    `
    UPDATE memory_operations SET
      status = ?,
      completed_at = ?,
      error_message = ?,
      result_metadata = ?
    WHERE id = ?
  `,
  ).run(
    update.status,
    nowIso(),
    update.errorMessage ?? null,
    update.resultMetadata ? JSON.stringify(update.resultMetadata) : null,
    operationId,
  );

  const row = db
    .prepare("SELECT * FROM memory_operations WHERE id = ?")
    .get(operationId) as Record<string, unknown> | undefined;
  return row ? mapMemoryOperationRow(row) : null;
}

export function listMemoryOperations(options?: {
  dealId?: string;
  limit?: number;
}): MemoryOperation[] {
  const db = getDb();
  const limit = options?.limit ?? 40;
  if (options?.dealId) {
    const rows = db
      .prepare(
        "SELECT * FROM memory_operations WHERE deal_id = ? ORDER BY started_at DESC LIMIT ?",
      )
      .all(options.dealId, limit) as Array<Record<string, unknown>>;
    return rows.map(mapMemoryOperationRow);
  }
  const rows = db
    .prepare("SELECT * FROM memory_operations ORDER BY started_at DESC LIMIT ?")
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map(mapMemoryOperationRow);
}

export function saveRecommendation(input: {
  dealId: string;
  interactionId?: string | null;
  toolType: IntelligenceToolType;
  promptQuery: string;
  statelessResponse?: string | null;
  memoryResponse: string;
  recalledEvidence: RecalledMemoryItem[];
  memoryOperationId?: string | null;
}): RecommendationRecord {
  const db = getDb();
  const id = `rec-${crypto.randomUUID().slice(0, 10)}`;
  const ts = nowIso();

  db.prepare(
    `
    INSERT INTO recommendations (
      id, deal_id, interaction_id, tool_type, prompt_query,
      stateless_response, memory_response, recalled_evidence, memory_operation_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    input.dealId,
    input.interactionId ?? null,
    input.toolType,
    input.promptQuery,
    input.statelessResponse ?? null,
    input.memoryResponse,
    JSON.stringify(input.recalledEvidence),
    input.memoryOperationId ?? null,
    ts,
  );

  recordActivityEvent({
    dealId: input.dealId,
    eventType: `intelligence_${input.toolType}`,
    title: `Generated ${input.toolType.replace(/_/g, " ")}`,
    detail: `Grounded in ${input.recalledEvidence.length} recalled Hindsight memory item(s)`,
    status: "success",
    source: "hindsight",
  });

  const row = db
    .prepare("SELECT * FROM recommendations WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapRecommendationRow(row);
}

export function listRecommendationsForDeal(
  dealId: string,
  limit = 15,
): RecommendationRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM recommendations WHERE deal_id = ? ORDER BY created_at DESC LIMIT ?",
    )
    .all(dealId, limit) as Array<Record<string, unknown>>;
  return rows.map(mapRecommendationRow);
}
