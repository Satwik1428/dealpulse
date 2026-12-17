import "server-only";
import crypto from "node:crypto";
import { getDb } from "@/lib/server/db/sqlite";
import {
  deriveDealBankId,
  recordActivityEvent,
} from "@/lib/server/repositories/activity.repository";
import { slugifyBankSegment } from "@/lib/utils/format";
import type {
  Deal,
  DealStage,
  DealStatus,
  DealWithStats,
  Stakeholder,
  StakeholderInfluence,
} from "@/types/deal";

function nowIso(): string {
  return new Date().toISOString();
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

const DEAL_WITH_STATS_SELECT = `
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
`;

function mapDealWithStats(row: Record<string, unknown>): DealWithStats {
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

export function listDealsWithStats(filters?: {
  search?: string;
  stage?: string;
  status?: string;
}): DealWithStats[] {
  const db = getDb();
  const rows = db
    .prepare(`${DEAL_WITH_STATS_SELECT} ORDER BY d.updated_at DESC`)
    .all() as Array<Record<string, unknown>>;

  let result = rows.map(mapDealWithStats);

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
    .prepare(`${DEAL_WITH_STATS_SELECT} WHERE d.id = ?`)
    .get(dealId) as Record<string, unknown> | undefined;
  return row ? mapDealWithStats(row) : null;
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
