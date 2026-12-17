import "server-only";
import crypto from "node:crypto";
import { getDb } from "@/lib/server/db/sqlite";
import { recordActivityEvent } from "@/lib/server/repositories/activity.repository";
import type {
  Interaction,
  InteractionType,
  InteractionWithDeal,
  MemorySyncStatus,
} from "@/types/interaction";

function nowIso(): string {
  return new Date().toISOString();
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
