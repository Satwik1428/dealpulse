"use client";

import { useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import type { RecalledEntity, RecalledMemoryItem } from "@/types/memory";
import { formatDateShort } from "@/lib/utils/format";

export function MemoryEvidence({
  memories,
  entities,
  lastQuery,
  recalling,
  recallError,
  onRunRecall,
}: {
  memories: RecalledMemoryItem[];
  entities: RecalledEntity[];
  lastQuery: string | null;
  recalling: boolean;
  recallError: string | null;
  onRunRecall: (query: string) => Promise<void>;
}) {
  const [query, setQuery] = useState(
    lastQuery || "What budget constraints, objections, competitors, and commitments exist?",
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    await onRunRecall(query.trim());
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
          Manual Hindsight Recall Query
        </h3>
        <form onSubmit={handleSubmit} className="flex gap-1.5">
          <label htmlFor="inspector-recall-input" className="visually-hidden">
            Manual recall query
          </label>
          <input
            id="inspector-recall-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Query this deal's Hindsight bank…"
            className="flex-1 min-w-0 border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-1.5 text-xs rounded-xs min-h-[36px]"
          />
          <button
            type="submit"
            disabled={recalling || query.trim().length < 3}
            className="inline-flex items-center gap-1 border border-[#171916] bg-[#C7F36B] px-3 py-1.5 text-xs font-semibold rounded-xs hover:bg-[#b8e858] disabled:opacity-55 whitespace-nowrap"
          >
            {recalling ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{recalling ? "Recalling…" : "Recall"}</span>
          </button>
        </form>
      </div>

      {recallError && (
        <div
          role="alert"
          className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-2.5 text-xs text-[#A13730] rounded-xs"
        >
          {recallError}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
            Retrieved Hindsight Facts ({memories.length})
          </h3>
          {lastQuery && (
            <span className="font-mono text-[10px] text-[#595F56] truncate max-w-[12rem]">
              from latest recall
            </span>
          )}
        </div>

        {memories.length === 0 ? (
          <p className="border border-[#DDE0D7] bg-[#F7F7F2] p-3 text-xs text-[#595F56] rounded-xs">
            No recalled facts displayed yet. Ask a question in Sales Chat or run a manual
            recall query above.
          </p>
        ) : (
          <ul className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
            {memories.map((mem) => (
              <li
                key={mem.id}
                className="border border-[#237A52]/30 bg-[#C7F36B]/10 p-2.5 rounded-xs text-xs space-y-1"
              >
                <p className="text-[#171916] leading-relaxed">{mem.text}</p>
                <div className="flex flex-wrap gap-2 font-mono text-[10px] text-[#595F56]">
                  {mem.documentId && <span>src: {mem.documentId}</span>}
                  {mem.type && <span>type: {mem.type}</span>}
                  {mem.occurredStart && (
                    <span>{formatDateShort(mem.occurredStart)}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {entities.length > 0 && (
        <div className="space-y-1.5">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
            Entity Observations ({entities.length})
          </h3>
          <ul className="space-y-1.5">
            {entities.map((ent) => (
              <li
                key={ent.entityId}
                className="border border-[#DDE0D7] bg-white p-2.5 rounded-xs text-xs space-y-1"
              >
                <p className="font-semibold">{ent.canonicalName}</p>
                <ul className="list-disc pl-4 text-[11px] text-[#595F56]">
                  {ent.observations.slice(0, 3).map((obs, idx) => (
                    <li key={idx}>{obs}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
