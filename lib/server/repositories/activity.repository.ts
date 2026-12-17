import "server-only";
import crypto from "node:crypto";
import { getDb } from "@/lib/server/db/sqlite";
import { slugifyBankSegment } from "@/lib/utils/format";
import type { ActivityEvent } from "@/types/memory";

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

export function deriveDealBankId(dealId: string): string {
  const clean = slugifyBankSegment(dealId) || crypto.randomUUID().slice(0, 12);
  return clean.startsWith("deal-")
    ? `dealpulse-${clean}`
    : `dealpulse-deal-${clean}`;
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
  const ts = new Date().toISOString();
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
