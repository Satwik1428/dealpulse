import crypto from "node:crypto";
import { getDb } from "@/lib/database/db";
import { slugifyBankSegment } from "@/lib/utils/format";
import type {
  Deal,
  DealStage,
  DealStatus,
  DealWithStats,
  Stakeholder,
  StakeholderInfluence,
} from "@/types/deal";
import type {
  Interaction,
  InteractionType,
  InteractionWithDeal,
  MemorySyncStatus,
} from "@/types/interaction";
import type {
  ActivityEvent,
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

export function deriveDealBankId(dealId: string): string {
  const clean = slugifyBankSegment(dealId) || crypto.randomUUID().slice(0, 12);
  return clean.startsWith("deal-")
    ? `dealpulse-${clean}`
    : `dealpulse-deal-${clean}`;
}

function mapDealRow(row: Record<string, unknown>): Deal {
  return {
    id: String(row.id),
    name: String(row.name),
    company: String(row.company),
    stage: String(row.stage) as DealStage,
    status: String(row.status) as DealStatus,
    value: Number(row.value ?? 0),
    currency: String(row.currency ?? "USD"),
    primaryContactName: String(row.primary_contact_name),
    primaryContactEmail: String(row.primary_contact_email ?? ""),
    primaryContactRole: String(row.primary_contact_role ?? ""),
    hindsightBankId: String(row.hindsight_bank_id),
    bankVerified: Boolean(row.bank_verified),
    nextAction: String(row.next_action ?? ""),
    nextActionDue: row.next_action_due ? String(row.next_action_due) : null,
    summary: String(row.summary ?? ""),
    isIllustrative: Boolean(row.is_illustrative),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapStakeholderRow(row: Record<string, unknown>): Stakeholder {
  return {
    id: String(row.id),
    dealId: String(row.deal_id),
    name: String(row.name),
    role: String(row.role),
    email: String(row.email ?? ""),
    influence: String(row.influence) as StakeholderInfluence,
    notes: String(row.notes ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapInteractionRow(row: Record<string, unknown>): Interaction {
  return {
    id: String(row.id),
    dealId: String(row.deal_id),
    contactName: String(row.contact_name),
    interactionType: String(row.interaction_type) as InteractionType,
    interactionDate: String(row.interaction_date),
    meetingNotes: String(row.meeting_notes),
    objections: String(row.objections ?? ""),
    competitors: String(row.competitors ?? ""),
    pricingRequirements: String(row.pricing_requirements ?? ""),
    stakeholderInfo: String(row.stakeholder_info ?? ""),
    commitments: String(row.commitments ?? ""),
    outcome: String(row.outcome ?? ""),
    nextAction: String(row.next_action ?? ""),
    followUpDate: row.follow_up_date ? String(row.follow_up_date) : null,
    memorySyncStatus: String(row.memory_sync_status) as MemorySyncStatus,
    hindsightDocumentId: row.hindsight_document_id
      ? String(row.hindsight_document_id)
      : null,
    lastSyncError: row.last_sync_error ? String(row.last_sync_error) : null,
    syncedAt: row.synced_at ? String(row.synced_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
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

function mapActivityRow(row: Record<string, unknown>): ActivityEvent {
  return {
    id: String(row.id),
    dealId: String(row.deal_id),
    eventType: String(row.event_type),
    title: String(row.title),
    detail: String(row.detail ?? ""),
    status: String(row.status) as ActivityEvent["status"],
    source: String(row.source) as ActivityEvent["source"],
    createdAt: String(row.created_at),
  };
}

export function listDealsWithStats(filters?: {
  search?: string;
  stage?: string;
  status?: string;
}): DealWithStats[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        d.*,
        (SELECT COUNT(*) FROM interactions i WHERE i.deal_id = d.id) AS interaction_count,
        (SELECT COUNT(*) FROM interactions i WHERE i.deal_id = d.id AND i.memory_sync_status = 'synced') AS synced_interaction_count,
        (SELECT COUNT(*) FROM interactions i WHERE i.deal_id = d.id AND i.memory_sync_status != 'synced') AS unsynced_interaction_count,
        (SELECT MAX(i.interaction_date) FROM interactions i WHERE i.deal_id = d.id) AS last_interaction_date,
        (SELECT MAX(m.completed_at) FROM memory_operations m WHERE m.deal_id = d.id AND m.operation_type = 'retain' AND m.status = 'succeeded') AS last_retain_at,
        (SELECT MAX(m.completed_at) FROM memory_operations m WHERE m.deal_id = d.id AND m.operation_type = 'recall' AND m.status = 'succeeded') AS last_recall_at,
        (SELECT COUNT(*) FROM memory_operations m WHERE m.deal_id = d.id AND m.status IN ('failed', 'retry_required')) AS failed_operation_count
      FROM deals d
      ORDER BY d.updated_at DESC
    `,
    )
    .all() as Array<Record<string, unknown>>;

  let result: DealWithStats[] = rows.map((row) => ({
    ...mapDealRow(row),
    interactionCount: Number(row.interaction_count ?? 0),
    syncedInteractionCount: Number(row.synced_interaction_count ?? 0),
    unsyncedInteractionCount: Number(row.unsynced_interaction_count ?? 0),
    lastInteractionDate: row.last_interaction_date
      ? String(row.last_interaction_date)
      : null,
    lastRetainAt: row.last_retain_at ? String(row.last_retain_at) : null,
    lastRecallAt: row.last_recall_at ? String(row.last_recall_at) : null,
    failedOperationCount: Number(row.failed_operation_count ?? 0),
  }));

  if (filters?.stage && filters.stage !== "all") {
    result = result.filter((d) => d.stage === filters.stage);
  }
  if (filters?.status && filters.status !== "all") {
    result = result.filter((d) => d.status === filters.status);
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.company.toLowerCase().includes(q) ||
        d.primaryContactName.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q),
    );
  }

  return result;
}

export function getDealById(dealId: string): DealWithStats | null {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT
        d.*,
        (SELECT COUNT(*) FROM interactions i WHERE i.deal_id = d.id) AS interaction_count,
        (SELECT COUNT(*) FROM interactions i WHERE i.deal_id = d.id AND i.memory_sync_status = 'synced') AS synced_interaction_count,
        (SELECT COUNT(*) FROM interactions i WHERE i.deal_id = d.id AND i.memory_sync_status != 'synced') AS unsynced_interaction_count,
        (SELECT MAX(i.interaction_date) FROM interactions i WHERE i.deal_id = d.id) AS last_interaction_date,
        (SELECT MAX(m.completed_at) FROM memory_operations m WHERE m.deal_id = d.id AND m.operation_type = 'retain' AND m.status = 'succeeded') AS last_retain_at,
        (SELECT MAX(m.completed_at) FROM memory_operations m WHERE m.deal_id = d.id AND m.operation_type = 'recall' AND m.status = 'succeeded') AS last_recall_at,
        (SELECT COUNT(*) FROM memory_operations m WHERE m.deal_id = d.id AND m.status IN ('failed', 'retry_required')) AS failed_operation_count
      FROM deals d
      WHERE d.id = ?
    `,
    )
    .get(dealId) as Record<string, unknown> | undefined;

  if (!row) return null;

  return {
    ...mapDealRow(row),
    interactionCount: Number(row.interaction_count ?? 0),
    syncedInteractionCount: Number(row.synced_interaction_count ?? 0),
    unsyncedInteractionCount: Number(row.unsynced_interaction_count ?? 0),
    lastInteractionDate: row.last_interaction_date
      ? String(row.last_interaction_date)
      : null,
    lastRetainAt: row.last_retain_at ? String(row.last_retain_at) : null,
    lastRecallAt: row.last_recall_at ? String(row.last_recall_at) : null,
    failedOperationCount: Number(row.failed_operation_count ?? 0),
  };
}

export function createDeal(input: {
  id?: string;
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
  isIllustrative?: boolean;
}): Deal {
  const db = getDb();
  const id =
    input.id ??
    `deal-${slugifyBankSegment(input.company) || "account"}-${crypto.randomUUID().slice(0, 6)}`;
  const hindsightBankId = deriveDealBankId(id);
  const ts = nowIso();

  db.prepare(
    `
    INSERT INTO deals (
      id, name, company, stage, status, value, currency,
      primary_contact_name, primary_contact_email, primary_contact_role,
      hindsight_bank_id, bank_verified, next_action, next_action_due,
      summary, is_illustrative, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    input.name,
    input.company,
    input.stage ?? "discovery",
    input.status ?? "active",
    input.value,
    input.currency ?? "USD",
    input.primaryContactName,
    input.primaryContactEmail ?? "",
    input.primaryContactRole ?? "",
    hindsightBankId,
    input.nextAction ?? "",
    input.nextActionDue ?? null,
    input.summary ?? "",
    input.isIllustrative ? 1 : 0,
    ts,
    ts,
  );

  recordActivityEvent({
    dealId: id,
    eventType: "deal_created",
    title: `Deal created: ${input.name}`,
    detail: `${input.company} • Dedicated bank ${hindsightBankId} assigned`,
    status: "info",
    source: "app",
  });

  const created = db.prepare("SELECT * FROM deals WHERE id = ?").get(id) as Record<
    string,
    unknown
  >;
  return mapDealRow(created);
}

export function updateDeal(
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
): Deal | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM deals WHERE id = ?").get(dealId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return null;

  const current = mapDealRow(existing);
  const ts = nowIso();

  db.prepare(
    `
    UPDATE deals SET
      name = ?,
      company = ?,
      stage = ?,
      status = ?,
      value = ?,
      currency = ?,
      primary_contact_name = ?,
      primary_contact_email = ?,
      primary_contact_role = ?,
      next_action = ?,
      next_action_due = ?,
      summary = ?,
      updated_at = ?
    WHERE id = ?
  `,
  ).run(
    patch.name ?? current.name,
    patch.company ?? current.company,
    patch.stage ?? current.stage,
    patch.status ?? current.status,
    patch.value ?? current.value,
    patch.currency ?? current.currency,
    patch.primaryContactName ?? current.primaryContactName,
    patch.primaryContactEmail ?? current.primaryContactEmail,
    patch.primaryContactRole ?? current.primaryContactRole,
    patch.nextAction ?? current.nextAction,
    patch.nextActionDue !== undefined ? patch.nextActionDue : current.nextActionDue,
    patch.summary ?? current.summary,
    ts,
    dealId,
  );

  recordActivityEvent({
    dealId,
    eventType: "deal_updated",
    title: "Deal details updated",
    detail: `Stage: ${patch.stage ?? current.stage} • Status: ${patch.status ?? current.status}`,
    status: "info",
    source: "app",
  });

  const updated = db.prepare("SELECT * FROM deals WHERE id = ?").get(dealId) as Record<
    string,
    unknown
  >;
  return mapDealRow(updated);
}

export function markDealBankVerified(dealId: string, verified: boolean): void {
  const db = getDb();
  db.prepare("UPDATE deals SET bank_verified = ?, updated_at = ? WHERE id = ?").run(
    verified ? 1 : 0,
    nowIso(),
    dealId,
  );
}

export function listStakeholdersForDeal(dealId: string): Stakeholder[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM stakeholders WHERE deal_id = ? ORDER BY created_at ASC")
    .all(dealId) as Array<Record<string, unknown>>;
  return rows.map(mapStakeholderRow);
}

export function createStakeholder(input: {
  id?: string;
  dealId: string;
  name: string;
  role: string;
  email?: string;
  influence?: StakeholderInfluence;
  notes?: string;
}): Stakeholder {
  const db = getDb();
  const id = input.id ?? `stk-${crypto.randomUUID().slice(0, 10)}`;
  const ts = nowIso();
  db.prepare(
    `
    INSERT INTO stakeholders (id, deal_id, name, role, email, influence, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    input.dealId,
    input.name,
    input.role,
    input.email ?? "",
    input.influence ?? "medium",
    input.notes ?? "",
    ts,
  );

  recordActivityEvent({
    dealId: input.dealId,
    eventType: "stakeholder_added",
    title: `Stakeholder added: ${input.name}`,
    detail: `${input.role} (${input.influence ?? "medium"})`,
    status: "info",
    source: "app",
  });

  const row = db.prepare("SELECT * FROM stakeholders WHERE id = ?").get(id) as Record<
    string,
    unknown
  >;
  return mapStakeholderRow(row);
}

export function listInteractionsForDeal(dealId: string): Interaction[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM interactions WHERE deal_id = ? ORDER BY interaction_date DESC, created_at DESC",
    )
    .all(dealId) as Array<Record<string, unknown>>;
  return rows.map(mapInteractionRow);
}

export function listRecentInteractions(limit = 20): InteractionWithDeal[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT i.*, d.name AS deal_name, d.company AS company, d.hindsight_bank_id AS hindsight_bank_id
      FROM interactions i
      JOIN deals d ON d.id = i.deal_id
      ORDER BY i.interaction_date DESC, i.created_at DESC
      LIMIT ?
    `,
    )
    .all(limit) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    ...mapInteractionRow(row),
    dealName: String(row.deal_name),
    company: String(row.company),
    hindsightBankId: String(row.hindsight_bank_id),
  }));
}

export function getInteractionById(interactionId: string): Interaction | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM interactions WHERE id = ?")
    .get(interactionId) as Record<string, unknown> | undefined;
  return row ? mapInteractionRow(row) : null;
}

export function createInteraction(input: {
  id?: string;
  dealId: string;
  contactName: string;
  interactionType: InteractionType;
  interactionDate: string;
  meetingNotes: string;
  objections?: string;
  competitors?: string;
  pricingRequirements?: string;
  stakeholderInfo?: string;
  commitments?: string;
  outcome?: string;
  nextAction?: string;
  followUpDate?: string | null;
}): Interaction {
  const db = getDb();
  const id = input.id ?? `int-${crypto.randomUUID().slice(0, 10)}`;
  const ts = nowIso();

  db.prepare(
    `
    INSERT INTO interactions (
      id, deal_id, contact_name, interaction_type, interaction_date,
      meeting_notes, objections, competitors, pricing_requirements,
      stakeholder_info, commitments, outcome, next_action, follow_up_date,
      memory_sync_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unsynced', ?, ?)
  `,
  ).run(
    id,
    input.dealId,
    input.contactName,
    input.interactionType,
    input.interactionDate,
    input.meetingNotes,
    input.objections ?? "",
    input.competitors ?? "",
    input.pricingRequirements ?? "",
    input.stakeholderInfo ?? "",
    input.commitments ?? "",
    input.outcome ?? "",
    input.nextAction ?? "",
    input.followUpDate ?? null,
    ts,
    ts,
  );

  if (input.nextAction && input.nextAction.trim().length > 0) {
    db.prepare(
      "UPDATE deals SET next_action = ?, next_action_due = COALESCE(?, next_action_due), updated_at = ? WHERE id = ?",
    ).run(input.nextAction.trim(), input.followUpDate ?? null, ts, input.dealId);
  } else {
    db.prepare("UPDATE deals SET updated_at = ? WHERE id = ?").run(ts, input.dealId);
  }

  recordActivityEvent({
    dealId: input.dealId,
    eventType: "interaction_logged",
    title: `Interaction logged with ${input.contactName}`,
    detail: input.outcome || input.meetingNotes.slice(0, 140),
    status: "info",
    source: "app",
  });

  const row = db.prepare("SELECT * FROM interactions WHERE id = ?").get(id) as Record<
    string,
    unknown
  >;
  return mapInteractionRow(row);
}

export function updateInteractionSyncState(
  interactionId: string,
  state: {
    memorySyncStatus: MemorySyncStatus;
    hindsightDocumentId?: string | null;
    lastSyncError?: string | null;
    syncedAt?: string | null;
  },
): Interaction | null {
  const db = getDb();
  const existing = getInteractionById(interactionId);
  if (!existing) return null;

  db.prepare(
    `
    UPDATE interactions SET
      memory_sync_status = ?,
      hindsight_document_id = COALESCE(?, hindsight_document_id),
      last_sync_error = ?,
      synced_at = COALESCE(?, synced_at),
      updated_at = ?
    WHERE id = ?
  `,
  ).run(
    state.memorySyncStatus,
    state.hindsightDocumentId ?? null,
    state.lastSyncError ?? null,
    state.syncedAt ?? null,
    nowIso(),
    interactionId,
  );

  return getInteractionById(interactionId);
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

export function recordActivityEvent(input: {
  dealId: string;
  eventType: string;
  title: string;
  detail?: string;
  status?: "info" | "success" | "warning" | "error";
  source?: "app" | "hindsight";
}): ActivityEvent {
  const db = getDb();
  const id = `act-${crypto.randomUUID().slice(0, 10)}`;
  const ts = nowIso();
  db.prepare(
    `
    INSERT INTO activity_events (id, deal_id, event_type, title, detail, status, source, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    input.dealId,
    input.eventType,
    input.title,
    input.detail ?? "",
    input.status ?? "info",
    input.source ?? "app",
    ts,
  );
  const row = db.prepare("SELECT * FROM activity_events WHERE id = ?").get(id) as Record<
    string,
    unknown
  >;
  return mapActivityRow(row);
}

export function listActivityEvents(options?: {
  dealId?: string;
  limit?: number;
}): Array<ActivityEvent & { dealName?: string; company?: string }> {
  const db = getDb();
  const limit = options?.limit ?? 40;
  if (options?.dealId) {
    const rows = db
      .prepare(
        "SELECT * FROM activity_events WHERE deal_id = ? ORDER BY created_at DESC LIMIT ?",
      )
      .all(options.dealId, limit) as Array<Record<string, unknown>>;
    return rows.map(mapActivityRow);
  }
  const rows = db
    .prepare(
      `
      SELECT a.*, d.name AS deal_name, d.company AS company
      FROM activity_events a
      JOIN deals d ON d.id = a.deal_id
      ORDER BY a.created_at DESC
      LIMIT ?
    `,
    )
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    ...mapActivityRow(row),
    dealName: String(row.deal_name),
    company: String(row.company),
  }));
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
    .filter((d) => d.nextAction.trim().length > 0 && d.status !== "won" && d.status !== "lost")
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
