"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
} from "lucide-react";
import { IllustrativeBadge, MemorySyncBadge } from "@/components/ui/badges";
import type { DealWithStats } from "@/types/deal";
import type { Interaction } from "@/types/interaction";
import type {
  MemoryOperation,
  RecalledEntity,
  RecalledMemoryItem,
} from "@/types/memory";
import {
  formatDateShort,
  formatDateTime,
  INTERACTION_TYPE_LABELS,
} from "@/lib/utils/format";

const PRESET_QUESTIONS = [
  "What has this prospect objected to so far?",
  "What budget constraints have they mentioned?",
  "Which competitors are they considering?",
  "What did our sales representative promise?",
  "What should we prepare before the next meeting?",
];

export function MemoryInspector({
  deals,
  interactionsByDeal,
  operationsByDeal,
  preselectedDealId,
  hindsightConfigured,
  hindsightReachable,
}: {
  deals: DealWithStats[];
  interactionsByDeal: Record<string, Interaction[]>;
  operationsByDeal: Record<string, MemoryOperation[]>;
  preselectedDealId?: string;
  hindsightConfigured: boolean;
  hindsightReachable: boolean;
}) {
  const router = useRouter();
  const initialDeal =
    deals.find((d) => d.id === preselectedDealId) ??
    deals.find((d) => d.id === "deal-helios-grid") ??
    deals[0] ??
    null;

  const [selectedDealId, setSelectedDealId] = useState(initialDeal?.id ?? "");
  const [query, setQuery] = useState(PRESET_QUESTIONS[0]);
  const [recalling, setRecalling] = useState(false);
  const [recallError, setRecallError] = useState<string | null>(null);
  const [recalled, setRecalled] = useState<{
    operationId: string;
    bankId: string;
    durationMs: number;
    memories: RecalledMemoryItem[];
    entities: RecalledEntity[];
  } | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const deal = deals.find((d) => d.id === selectedDealId) ?? null;
  const interactions = interactionsByDeal[selectedDealId] ?? [];
  const operations = operationsByDeal[selectedDealId] ?? [];
  const currentInteraction = interactions[0] ?? null;
  const priorInteractions = interactions.slice(1);

  async function executeRecall(targetQuery: string) {
    if (!deal) return;
    setRecalling(true);
    setRecallError(null);
    try {
      const res = await fetch("/api/memory/recall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: deal.id,
          query: targetQuery,
          budget: "mid",
          maxTokens: 2500,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRecallError(data.error || "Hindsight recall failed.");
        return;
      }
      setRecalled({
        operationId: data.operationId,
        bankId: data.bankId,
        durationMs: data.durationMs,
        memories: data.memories ?? [],
        entities: data.entities ?? [],
      });
      router.refresh();
    } catch (err) {
      setRecallError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRecalling(false);
    }
  }

  async function handleRetryInteraction(interactionId: string) {
    setRetryingId(interactionId);
    setRecallError(null);
    try {
      const res = await fetch(`/api/interactions/${interactionId}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setRecallError(data.error || "Retry failed.");
      }
      router.refresh();
    } catch (err) {
      setRecallError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRetryingId(null);
    }
  }

  if (!deal) {
    return (
      <div className="border border-[#DDE0D7] bg-white p-8 rounded-xs text-center space-y-3">
        <p className="text-sm font-medium">No deal banks exist yet.</p>
        <Link
          href="/workspace"
          className="inline-flex items-center border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold rounded-xs"
        >
          Seed Sample Deals in Overview
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Deal Bank Header */}
      <section className="border border-[#DDE0D7] bg-white p-5 rounded-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <label
              htmlFor="inspector-deal-select"
              className="block font-mono text-[11px] uppercase tracking-wider text-[#595F56] mb-1"
            >
              Inspect Hindsight Bank for Deal
            </label>
            <select
              id="inspector-deal-select"
              value={selectedDealId}
              onChange={(e) => {
                setSelectedDealId(e.target.value);
                setRecalled(null);
                setRecallError(null);
              }}
              className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[42px]"
            >
              {deals.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.company} — {d.name} ({d.hindsightBankId})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {deal.isIllustrative && <IllustrativeBadge />}
            <span
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-xs rounded-xs ${
                hindsightReachable
                  ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
                  : "border-[#C34B43]/35 bg-[#C34B43]/10 text-[#A13730]"
              }`}
            >
              {hindsightReachable ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {hindsightReachable
                  ? "Hindsight Connected"
                  : hindsightConfigured
                    ? "Hindsight Unreachable"
                    : "Credentials Missing"}
              </span>
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#DDE0D7] text-xs">
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Hindsight Bank ID
            </dt>
            <dd className="mt-1 font-mono font-semibold break-all">
              {deal.hindsightBankId}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Last Successful Retain
            </dt>
            <dd className="mt-1 font-mono">
              {deal.lastRetainAt ? formatDateTime(deal.lastRetainAt) : "Not yet retained"}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Last Successful Recall
            </dt>
            <dd className="mt-1 font-mono">
              {deal.lastRecallAt ? formatDateTime(deal.lastRecallAt) : "Not yet queried"}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Failed / Retry Operations
            </dt>
            <dd
              className={`mt-1 font-mono font-semibold ${
                deal.failedOperationCount > 0 ? "text-[#A13730]" : "text-[#1D6644]"
              }`}
            >
              {deal.failedOperationCount}
            </dd>
          </div>
        </dl>
      </section>

      {/* Manual Recall Interface */}
      <section className="border border-[#171916] bg-white p-5 rounded-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Brain className="h-4 w-4" aria-hidden="true" />
            <span>Manual Memory Recall</span>
          </h2>
          <Link
            href={`/intelligence?dealId=${deal.id}`}
            className="text-xs font-medium underline"
          >
            Compare Before vs. After →
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Suggested recall queries">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuery(q);
                void executeRecall(q);
              }}
              className={`border px-2.5 py-1 text-xs rounded-xs transition-colors ${
                query === q
                  ? "border-[#171916] bg-[#C7F36B] font-medium"
                  : "border-[#DDE0D7] bg-[#F7F7F2] hover:bg-[#EAECE5]"
              }`}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void executeRecall(query);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <label htmlFor="manual-recall-query" className="visually-hidden">
            Recall query
          </label>
          <input
            id="manual-recall-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            required
            className="flex-1 border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[42px]"
          />
          <button
            type="submit"
            disabled={recalling}
            className="inline-flex items-center justify-center gap-2 border border-[#171916] bg-[#C7F36B] px-5 py-2 text-xs font-semibold rounded-xs hover:bg-[#b8e858] disabled:opacity-60 whitespace-nowrap"
          >
            {recalling ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{recalling ? "Querying Hindsight…" : "Run Recall"}</span>
          </button>
        </form>

        {recallError && (
          <div
            role="alert"
            className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-3 text-xs text-[#A13730] rounded-xs"
          >
            {recallError}
          </div>
        )}

        {recalled && (
          <div className="border-t border-[#DDE0D7] pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#595F56]">
              <span>
                Returned {recalled.memories.length} memory snippet(s) &amp;{" "}
                {recalled.entities.length} entity observation(s) from {recalled.bankId}
              </span>
              <span>
                op: {recalled.operationId.slice(0, 8)} • {recalled.durationMs}ms
              </span>
            </div>

            {recalled.memories.length === 0 ? (
              <p className="border border-[#DDE0D7] bg-[#F7F7F2] p-4 text-xs text-[#595F56] rounded-xs">
                No relevant historical memories found in bank{" "}
                <code className="font-mono">{recalled.bankId}</code>. Ensure this
                deal&apos;s interactions have been retained first.
              </p>
            ) : (
              <ul className="space-y-2">
                {recalled.memories.map((item) => (
                  <li
                    key={item.id}
                    className="border border-[#DDE0D7] bg-[#F7F7F2] p-3.5 rounded-xs space-y-1.5"
                  >
                    <p className="text-xs text-[#171916] leading-relaxed">
                      {item.text}
                    </p>
                    <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#595F56]">
                      {item.type && <span>type: {item.type}</span>}
                      {item.documentId && <span>source: {item.documentId}</span>}
                      {item.occurredStart && (
                        <span>occurred: {formatDateShort(item.occurredStart)}</span>
                      )}
                      {item.score !== null && (
                        <span>score: {item.score.toFixed(3)}</span>
                      )}
                      {item.entities.length > 0 && (
                        <span>entities: {item.entities.join(", ")}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {recalled.entities.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                  Consolidated Entity Observations
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {recalled.entities.map((ent) => (
                    <div
                      key={ent.entityId}
                      className="border border-[#DDE0D7] bg-white p-3 rounded-xs text-xs space-y-1"
                    >
                      <p className="font-semibold">{ent.canonicalName}</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#595F56]">
                        {ent.observations.map((obs, idx) => (
                          <li key={idx}>{obs}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Current vs Previously Retained Separation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-[#DDE0D7] bg-white p-4 rounded-xs space-y-3">
          <h2 className="text-sm font-semibold">
            1. Current Interaction Data (Latest)
          </h2>
          {!currentInteraction ? (
            <p className="text-xs text-[#595F56]">No interactions recorded yet.</p>
          ) : (
            <div className="border border-[#DDE0D7] bg-[#F7F7F2] p-3.5 rounded-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold">
                  {formatDateShort(currentInteraction.interactionDate)} •{" "}
                  {INTERACTION_TYPE_LABELS[currentInteraction.interactionType]}
                </span>
                <MemorySyncBadge status={currentInteraction.memorySyncStatus} />
              </div>
              <p className="text-xs text-[#171916] leading-relaxed">
                {currentInteraction.meetingNotes}
              </p>
              {currentInteraction.memorySyncStatus !== "synced" && (
                <button
                  type="button"
                  onClick={() => handleRetryInteraction(currentInteraction.id)}
                  disabled={retryingId === currentInteraction.id}
                  className="inline-flex items-center gap-1 border border-[#171916] bg-white px-2.5 py-1 text-[11px] font-medium rounded-xs"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Retain Now</span>
                </button>
              )}
            </div>
          )}
        </section>

        <section className="border border-[#DDE0D7] bg-white p-4 rounded-xs space-y-3">
          <h2 className="text-sm font-semibold">
            2. Previously Retained Interactions ({priorInteractions.length})
          </h2>
          {priorInteractions.length === 0 ? (
            <p className="text-xs text-[#595F56]">
              No earlier historical interactions yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {priorInteractions.map((item) => (
                <li
                  key={item.id}
                  className="border border-[#DDE0D7] bg-[#F7F7F2] p-3 rounded-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold">
                      {formatDateShort(item.interactionDate)} •{" "}
                      {INTERACTION_TYPE_LABELS[item.interactionType]}
                    </span>
                    <MemorySyncBadge status={item.memorySyncStatus} />
                  </div>
                  <p className="text-xs text-[#171916] line-clamp-2">
                    {item.meetingNotes}
                  </p>
                  {item.memorySyncStatus !== "synced" && (
                    <button
                      type="button"
                      onClick={() => handleRetryInteraction(item.id)}
                      disabled={retryingId === item.id}
                      className="inline-flex items-center gap-1 border border-[#171916] bg-white px-2 py-0.5 text-[11px] font-medium rounded-xs"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Retry Retain</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Memory Operation Audit Table */}
      <section className="border border-[#DDE0D7] bg-white rounded-xs">
        <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
          <h2 id="ops-audit-heading" className="text-sm font-semibold flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Memory Operations Audit Log ({operations.length})</span>
          </h2>
        </div>
        {operations.length === 0 ? (
          <p className="p-6 text-xs text-[#595F56]">
            No memory operations recorded for this deal yet.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="ops-audit-heading"
            className="overflow-x-auto"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DDE0D7] bg-[#EAECE5]/55 font-mono text-[11px] uppercase text-[#595F56]">
                  <th scope="col" className="py-2 px-4">
                    Operation
                  </th>
                  <th scope="col" className="py-2 px-3">
                    Status
                  </th>
                  <th scope="col" className="py-2 px-3">
                    Summary
                  </th>
                  <th scope="col" className="py-2 px-3">
                    Started
                  </th>
                  <th scope="col" className="py-2 px-4">
                    Result / Error
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE0D7]">
                {operations.map((op) => (
                  <tr key={op.id} className="align-top">
                    <td className="py-2.5 px-4 font-mono font-semibold uppercase whitespace-nowrap">
                      {op.operationType}
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 border rounded-xs ${
                          op.status === "succeeded"
                            ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
                            : op.status === "failed" || op.status === "retry_required"
                              ? "border-[#C34B43]/35 bg-[#C34B43]/10 text-[#A13730]"
                              : "border-[#DDE0D7] bg-[#EAECE5] text-[#595F56]"
                        }`}
                      >
                        {op.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#171916] max-w-sm">
                      {op.querySummary}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#595F56] whitespace-nowrap">
                      {formatDateTime(op.startedAt)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">
                      {op.errorMessage ? (
                        <span className="text-[#A13730]">{op.errorMessage}</span>
                      ) : op.resultMetadata ? (
                        <span className="text-[#595F56]">
                          {JSON.stringify(op.resultMetadata)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
