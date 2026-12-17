"use client";

import { Brain, RefreshCw } from "lucide-react";
import { IllustrativeBadge, MemorySyncBadge } from "@/components/ui/badges";
import { MemoryEvidence } from "@/components/workspace/memory-evidence";
import { MemoryOperationStatus } from "@/components/workspace/memory-operation-status";
import type { DealWithStats } from "@/types/deal";
import type { Interaction } from "@/types/interaction";
import type {
  MemoryOperation,
  RecalledEntity,
  RecalledMemoryItem,
} from "@/types/memory";
import {
  formatCurrency,
  formatDateShort,
  INTERACTION_TYPE_LABELS,
} from "@/lib/utils/format";

export function WorkspaceMemoryInspector({
  deal,
  interactions,
  operations,
  recalledMemories,
  recalledEntities,
  lastRecallQuery,
  recalling,
  recallError,
  retryingId,
  syncingAll,
  hindsightConfigured,
  hindsightReachable,
  onRunRecall,
  onRetryInteraction,
  onSyncAll,
}: {
  deal: DealWithStats | null;
  interactions: Interaction[];
  operations: MemoryOperation[];
  recalledMemories: RecalledMemoryItem[];
  recalledEntities: RecalledEntity[];
  lastRecallQuery: string | null;
  recalling: boolean;
  recallError: string | null;
  retryingId: string | null;
  syncingAll: boolean;
  hindsightConfigured: boolean;
  hindsightReachable: boolean;
  onRunRecall: (query: string) => Promise<void>;
  onRetryInteraction: (interactionId: string) => Promise<void>;
  onSyncAll: () => Promise<void>;
}) {
  if (!deal) {
    return (
      <aside className="border border-[#DDE0D7] bg-white p-5 rounded-xs text-xs text-[#595F56]">
        Select or create a deal to inspect its Hindsight memory bank.
      </aside>
    );
  }

  return (
    <aside
      aria-label="Hindsight Memory Inspector"
      className="border border-[#171916] bg-white rounded-xs flex flex-col"
    >
      {/* Inspector Header */}
      <div className="px-4 py-3 border-b border-[#DDE0D7] bg-[#EAECE5]/75 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-[#171916] shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold truncate">Hindsight Memory Inspector</h2>
          </div>
          <p className="text-[11px] text-[#595F56] truncate">
            {deal.company} • {formatCurrency(deal.value, deal.currency)} •{" "}
            {deal.syncedInteractionCount}/{interactions.length} retained
          </p>
        </div>
        {deal.isIllustrative && <IllustrativeBadge />}
      </div>

      <div className="p-4 space-y-5">
        <MemoryOperationStatus
          deal={deal}
          operations={operations}
          hindsightConfigured={hindsightConfigured}
          hindsightReachable={hindsightReachable}
        />

        <MemoryEvidence
          memories={recalledMemories}
          entities={recalledEntities}
          lastQuery={lastRecallQuery}
          recalling={recalling}
          recallError={recallError}
          onRunRecall={onRunRecall}
        />

        {/* Application Database Records vs Retained Status */}
        <div className="space-y-2 pt-2 border-t border-[#DDE0D7]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
              Database Interactions &amp; Sync ({interactions.length})
            </h3>
            {deal.unsyncedInteractionCount > 0 && (
              <button
                type="button"
                onClick={onSyncAll}
                disabled={syncingAll}
                className="inline-flex items-center gap-1 border border-[#171916] bg-[#C7F36B] px-2 py-0.5 text-[11px] font-semibold rounded-xs hover:bg-[#b8e858] disabled:opacity-55"
              >
                <RefreshCw
                  className={`h-3 w-3 ${syncingAll ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{syncingAll ? "Retaining…" : `Sync ${deal.unsyncedInteractionCount}`}</span>
              </button>
            )}
          </div>

          {interactions.length === 0 ? (
            <p className="text-xs text-[#595F56]">
              No interactions logged yet. Switch the composer to{" "}
              <strong>Log Interaction</strong> to add one.
            </p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {interactions.map((item) => (
                <li
                  key={item.id}
                  className="border border-[#DDE0D7] bg-[#F7F7F2] p-2.5 rounded-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[#171916]">
                      {formatDateShort(item.interactionDate)} •{" "}
                      {INTERACTION_TYPE_LABELS[item.interactionType]}
                    </span>
                    <MemorySyncBadge status={item.memorySyncStatus} />
                  </div>
                  <p className="text-xs text-[#171916] line-clamp-2">
                    {item.meetingNotes}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-[#595F56]">
                      id: {item.id}
                    </span>
                    {item.memorySyncStatus !== "synced" && (
                      <button
                        type="button"
                        onClick={() => onRetryInteraction(item.id)}
                        disabled={retryingId === item.id}
                        className="inline-flex items-center gap-1 border border-[#171916] bg-white px-2 py-0.5 text-[10px] font-semibold rounded-xs hover:bg-[#EAECE5] disabled:opacity-55"
                      >
                        <RefreshCw
                          className={`h-2.5 w-2.5 ${
                            retryingId === item.id ? "animate-spin" : ""
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {retryingId === item.id ? "Retaining…" : "Retry Retain"}
                        </span>
                      </button>
                    )}
                  </div>
                  {item.lastSyncError && (
                    <p className="font-mono text-[10px] text-[#A13730]">
                      {item.lastSyncError}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
