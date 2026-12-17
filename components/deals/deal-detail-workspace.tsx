"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  GitCompare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  UserPlus,
} from "lucide-react";
import {
  DealStageBadge,
  DealStatusBadge,
  IllustrativeBadge,
  MemorySyncBadge,
} from "@/components/ui/badges";
import {
  DEAL_STAGES,
  DEAL_STATUSES,
  STAKEHOLDER_INFLUENCES,
  type DealStage,
  type DealStatus,
  type DealWithStats,
  type Stakeholder,
  type StakeholderInfluence,
} from "@/types/deal";
import type { Interaction } from "@/types/interaction";
import type {
  ActivityEvent,
  MemoryOperation,
  RecalledMemoryItem,
} from "@/types/memory";
import {
  formatCurrency,
  formatDateShort,
  formatDateTime,
  INFLUENCE_LABELS,
  INTERACTION_TYPE_LABELS,
  STAGE_LABELS,
  STATUS_LABELS,
} from "@/lib/utils/format";

export function DealDetailWorkspace({
  initialDeal,
  initialStakeholders,
  initialInteractions,
  initialMemoryOps,
  initialActivity,
}: {
  initialDeal: DealWithStats;
  initialStakeholders: Stakeholder[];
  initialInteractions: Interaction[];
  initialMemoryOps: MemoryOperation[];
  initialActivity: ActivityEvent[];
}) {
  const router = useRouter();
  const deal = initialDeal;
  const stakeholders = initialStakeholders;
  const interactions = initialInteractions;
  const memoryOps = initialMemoryOps;
  const activity = initialActivity;

  // Deal editor state
  const [editing, setEditing] = useState(false);
  const [stage, setStage] = useState<DealStage>(deal.stage);
  const [status, setStatus] = useState<DealStatus>(deal.status);
  const [value, setValue] = useState(String(deal.value));
  const [nextAction, setNextAction] = useState(deal.nextAction);
  const [nextActionDue, setNextActionDue] = useState(deal.nextActionDue ?? "");
  const [summary, setSummary] = useState(deal.summary);
  const [savingDeal, setSavingDeal] = useState(false);

  // Stakeholder quick add
  const [showStkForm, setShowStkForm] = useState(false);
  const [stkName, setStkName] = useState("");
  const [stkRole, setStkRole] = useState("");
  const [stkEmail, setStkEmail] = useState("");
  const [stkInfluence, setStkInfluence] = useState<StakeholderInfluence>("evaluator");
  const [stkNotes, setStkNotes] = useState("");
  const [addingStk, setAddingStk] = useState(false);

  // Sync & Recall state
  const [syncingAll, setSyncingAll] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [recallQuery, setRecallQuery] = useState(
    "What pricing objections, budget caps, competitors, security requirements, and commitments have appeared?",
  );
  const [recalling, setRecalling] = useState(false);
  const [recallError, setRecallError] = useState<string | null>(null);
  const [recalledItems, setRecalledItems] = useState<RecalledMemoryItem[] | null>(
    null,
  );

  // Derived structured memory summary from interactions
  const objectionsList = interactions
    .map((i) => i.objections.trim())
    .filter(Boolean);
  const competitorsList = interactions
    .map((i) => i.competitors.trim())
    .filter(Boolean);
  const commitmentsList = interactions
    .map((i) => i.commitments.trim())
    .filter(Boolean);

  async function handleSaveDeal(e: React.FormEvent) {
    e.preventDefault();
    setSavingDeal(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/deals/${deal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stage,
          status,
          value: Number(value) || 0,
          nextAction,
          nextActionDue: nextActionDue || null,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: "error", text: data.error || "Update failed." });
        return;
      }
      setEditing(false);
      setFeedback({ kind: "success", text: "Deal updated." });
      router.refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setSavingDeal(false);
    }
  }

  async function handleAddStakeholder(e: React.FormEvent) {
    e.preventDefault();
    setAddingStk(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/deals/${deal.id}/stakeholders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: stkName,
          role: stkRole,
          email: stkEmail,
          influence: stkInfluence,
          notes: stkNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: "error", text: data.error || "Could not add stakeholder." });
        return;
      }
      setStkName("");
      setStkRole("");
      setStkEmail("");
      setStkNotes("");
      setShowStkForm(false);
      setFeedback({ kind: "success", text: `Added ${data.stakeholder.name}.` });
      router.refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setAddingStk(false);
    }
  }

  async function handleRetryInteraction(interactionId: string) {
    setRetryingId(interactionId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/interactions/${interactionId}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          kind: "error",
          text: data.error || "Hindsight retain retry failed.",
        });
        router.refresh();
        return;
      }
      setFeedback({
        kind: "success",
        text: `Retained interaction in bank ${data.hindsight.bankId}.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setRetryingId(null);
    }
  }

  async function handleSyncAll() {
    setSyncingAll(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/deals/${deal.id}/sync`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ kind: "error", text: data.error || "Sync failed." });
        return;
      }
      if (data.failed > 0) {
        setFeedback({
          kind: "error",
          text: `Synced ${data.synced} interaction(s), ${data.failed} failed: ${data.errors?.[0]?.error ?? ""}`,
        });
      } else {
        setFeedback({
          kind: "success",
          text: `Confirmed ${data.synced} interaction(s) retained in Hindsight bank ${deal.hindsightBankId}.`,
        });
      }
      router.refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setSyncingAll(false);
    }
  }

  async function handleQuickRecall(e: React.FormEvent) {
    e.preventDefault();
    setRecalling(true);
    setRecallError(null);
    try {
      const res = await fetch("/api/memory/recall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: deal.id,
          query: recallQuery,
          budget: "mid",
          maxTokens: 2048,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRecallError(data.error || "Recall failed.");
        return;
      }
      setRecalledItems(data.memories ?? []);
      router.refresh();
    } catch (err) {
      setRecallError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRecalling(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`border px-4 py-2.5 text-xs rounded-xs ${
            feedback.kind === "success"
              ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
              : "border-[#C34B43]/40 bg-[#C34B43]/10 text-[#A13730]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Top Overview + Bank Bar */}
      <section className="border border-[#DDE0D7] bg-white p-5 rounded-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <DealStageBadge stage={deal.stage} />
              <DealStatusBadge status={deal.status} />
              {deal.isIllustrative && <IllustrativeBadge />}
              <span className="font-mono text-xs font-semibold">
                {formatCurrency(deal.value, deal.currency)}
              </span>
            </div>
            <p className="text-sm text-[#171916] max-w-3xl leading-relaxed">
              {deal.summary || "No summary recorded yet."}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#595F56] font-mono">
              <span>
                Bank:{" "}
                <code className="bg-[#EAECE5] px-1.5 py-0.5 text-[#171916] rounded-xs">
                  {deal.hindsightBankId}
                </code>
              </span>
              <span>
                {deal.syncedInteractionCount}/{interactions.length} interactions retained
              </span>
              <span>
                Primary: {deal.primaryContactName}
                {deal.primaryContactRole ? ` (${deal.primaryContactRole})` : ""}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-1.5 text-xs font-medium rounded-xs hover:bg-[#EAECE5]"
            >
              {editing ? "Close Editor" : "Edit Deal"}
            </button>
            {deal.unsyncedInteractionCount > 0 && (
              <button
                type="button"
                onClick={handleSyncAll}
                disabled={syncingAll}
                className="inline-flex items-center gap-1.5 border border-[#171916] bg-white px-3 py-1.5 text-xs font-semibold rounded-xs hover:bg-[#EAECE5] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncingAll ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>
                  {syncingAll
                    ? "Retaining…"
                    : `Sync ${deal.unsyncedInteractionCount} Unretained`}
                </span>
              </button>
            )}
            <Link
              href={`/memory?dealId=${deal.id}`}
              className="inline-flex items-center gap-1.5 border border-[#DDE0D7] bg-white px-3 py-1.5 text-xs font-medium rounded-xs hover:bg-[#EAECE5]"
            >
              <Brain className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Memory Inspector</span>
            </Link>
            <Link
              href={`/intelligence?dealId=${deal.id}`}
              className="inline-flex items-center gap-1.5 border border-[#171916] bg-[#C7F36B] px-3 py-1.5 text-xs font-semibold rounded-xs hover:bg-[#b8e858]"
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Before / After</span>
            </Link>
          </div>
        </div>

        {editing && (
          <form
            onSubmit={handleSaveDeal}
            className="pt-4 border-t border-[#DDE0D7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div>
              <label htmlFor="edit-stage" className="block text-xs font-medium mb-1">
                Stage
              </label>
              <select
                id="edit-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as DealStage)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-2 text-xs rounded-xs min-h-[38px]"
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="edit-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DealStatus)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-2 text-xs rounded-xs min-h-[38px]"
              >
                {DEAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-value" className="block text-xs font-medium mb-1">
                Value ({deal.currency})
              </label>
              <input
                id="edit-value"
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-2 text-xs rounded-xs min-h-[38px]"
              />
            </div>
            <div>
              <label htmlFor="edit-due" className="block text-xs font-medium mb-1">
                Next Action Due
              </label>
              <input
                id="edit-due"
                type="date"
                value={nextActionDue}
                onChange={(e) => setNextActionDue(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-2 text-xs rounded-xs min-h-[38px]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-next-action" className="block text-xs font-medium mb-1">
                Next Action
              </label>
              <input
                id="edit-next-action"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-2 text-xs rounded-xs min-h-[38px]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-summary" className="block text-xs font-medium mb-1">
                Summary
              </label>
              <input
                id="edit-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-2 text-xs rounded-xs min-h-[38px]"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                disabled={savingDeal}
                className="inline-flex items-center gap-1.5 border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold rounded-xs hover:bg-[#b8e858]"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingDeal ? "Saving…" : "Save Deal Changes"}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Main 12-col Contextual Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 cols: Interactions + Quick Recall */}
        <div className="lg:col-span-8 space-y-6">
          {/* Structured Deal Knowledge Strip */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-[#DDE0D7] bg-white p-4 rounded-xs">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Objections Logged ({objectionsList.length})
              </h2>
              {objectionsList.length === 0 ? (
                <p className="mt-2 text-xs text-[#595F56]">None recorded yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-[#171916]">
                  {objectionsList.map((o, i) => (
                    <li key={i} className="border-l-2 border-[#C34B43] pl-2">
                      {o}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border border-[#DDE0D7] bg-white p-4 rounded-xs">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Competitors Mentioned
              </h2>
              {competitorsList.length === 0 ? (
                <p className="mt-2 text-xs text-[#595F56]">None mentioned yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-[#171916]">
                  {competitorsList.map((c, i) => (
                    <li key={i} className="border-l-2 border-[#9A6314] pl-2">
                      {c}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border border-[#DDE0D7] bg-white p-4 rounded-xs">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Commitments Made
              </h2>
              {commitmentsList.length === 0 ? (
                <p className="mt-2 text-xs text-[#595F56]">None logged yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-[#171916]">
                  {commitmentsList.map((c, i) => (
                    <li key={i} className="border-l-2 border-[#237A52] pl-2">
                      {c}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Inline Hindsight Recall Query */}
          <section className="border border-[#171916] bg-white p-4 rounded-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Brain className="h-4 w-4" aria-hidden="true" />
                <span>Recall from Deal Bank ({deal.hindsightBankId})</span>
              </h2>
              <Link
                href={`/intelligence?dealId=${deal.id}`}
                className="inline-flex items-center gap-1 text-xs font-medium underline"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Open Intelligence Tools
              </Link>
            </div>

            <form onSubmit={handleQuickRecall} className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="quick-recall-input" className="visually-hidden">
                Recall query for this deal
              </label>
              <input
                id="quick-recall-input"
                value={recallQuery}
                onChange={(e) => setRecallQuery(e.target.value)}
                className="flex-1 border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs min-h-[40px]"
              />
              <button
                type="submit"
                disabled={recalling}
                className="inline-flex items-center justify-center gap-1.5 border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold rounded-xs hover:bg-[#b8e858] disabled:opacity-60 whitespace-nowrap"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{recalling ? "Recalling…" : "Recall Memory"}</span>
              </button>
            </form>

            {recallError && (
              <div
                role="alert"
                className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-3 text-xs text-[#A13730] rounded-xs flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{recallError}</span>
              </div>
            )}

            {recalledItems !== null && (
              <div className="border-t border-[#DDE0D7] pt-3 space-y-2">
                {recalledItems.length === 0 ? (
                  <p className="text-xs text-[#595F56]">
                    No relevant historical memories returned from Hindsight for this query.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {recalledItems.map((m) => (
                      <li
                        key={m.id}
                        className="border border-[#DDE0D7] bg-[#F7F7F2] p-3 rounded-xs text-xs space-y-1"
                      >
                        <p className="text-[#171916] leading-relaxed">{m.text}</p>
                        <div className="font-mono text-[11px] text-[#595F56] flex flex-wrap gap-3">
                          {m.type && <span>type: {m.type}</span>}
                          {m.documentId && <span>source: {m.documentId}</span>}
                          {m.occurredStart && (
                            <span>occurred: {formatDateShort(m.occurredStart)}</span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Interactions History */}
          <section className="border border-[#DDE0D7] bg-white rounded-xs">
            <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Interaction History ({interactions.length})
              </h2>
              <Link
                href={`/interactions?dealId=${deal.id}`}
                className="inline-flex items-center gap-1 border border-[#171916] bg-[#C7F36B] px-2.5 py-1 text-xs font-semibold rounded-xs hover:bg-[#b8e858]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log Interaction</span>
              </Link>
            </div>

            {interactions.length === 0 ? (
              <p className="p-6 text-xs text-[#595F56]">
                No interactions recorded yet. Log the first discovery call to start building
                this deal&apos;s Hindsight memory.
              </p>
            ) : (
              <ol className="divide-y divide-[#DDE0D7]">
                {interactions.map((item) => (
                  <li key={item.id} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold">
                          {formatDateShort(item.interactionDate)}
                        </span>
                        <span className="border border-[#DDE0D7] bg-[#EAECE5] px-2 py-0.5 text-[11px] rounded-xs">
                          {INTERACTION_TYPE_LABELS[item.interactionType]}
                        </span>
                        <span className="text-xs text-[#595F56]">
                          with {item.contactName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MemorySyncBadge status={item.memorySyncStatus} />
                        {item.memorySyncStatus !== "synced" && (
                          <button
                            type="button"
                            onClick={() => handleRetryInteraction(item.id)}
                            disabled={retryingId === item.id}
                            className="inline-flex items-center gap-1 border border-[#171916] bg-white px-2 py-0.5 text-[11px] font-medium rounded-xs hover:bg-[#EAECE5] disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${
                                retryingId === item.id ? "animate-spin" : ""
                              }`}
                              aria-hidden="true"
                            />
                            <span>
                              {retryingId === item.id ? "Retaining…" : "Retain Now"}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#171916] leading-relaxed whitespace-pre-line">
                      {item.meetingNotes}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      {item.pricingRequirements && (
                        <div className="bg-[#F7F7F2] border border-[#DDE0D7] p-2 rounded-xs">
                          <span className="font-mono uppercase text-[#595F56] block">
                            Pricing / Budget
                          </span>
                          <span>{item.pricingRequirements}</span>
                        </div>
                      )}
                      {item.objections && (
                        <div className="bg-[#F7F7F2] border border-[#DDE0D7] p-2 rounded-xs">
                          <span className="font-mono uppercase text-[#595F56] block">
                            Objections
                          </span>
                          <span>{item.objections}</span>
                        </div>
                      )}
                      {item.competitors && (
                        <div className="bg-[#F7F7F2] border border-[#DDE0D7] p-2 rounded-xs">
                          <span className="font-mono uppercase text-[#595F56] block">
                            Competitors
                          </span>
                          <span>{item.competitors}</span>
                        </div>
                      )}
                      {item.commitments && (
                        <div className="bg-[#F7F7F2] border border-[#DDE0D7] p-2 rounded-xs">
                          <span className="font-mono uppercase text-[#595F56] block">
                            Commitments
                          </span>
                          <span>{item.commitments}</span>
                        </div>
                      )}
                    </div>

                    {item.lastSyncError && (
                      <p className="text-[11px] text-[#A13730] font-mono">
                        Last sync error: {item.lastSyncError}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Right 4 cols: Next Action, Stakeholders, Activity & Ops */}
        <div className="lg:col-span-4 space-y-6">
          <section className="border border-[#DDE0D7] bg-white p-4 rounded-xs space-y-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
              Current Next Action
            </h2>
            <p className="text-sm font-medium text-[#171916]">
              {deal.nextAction || "No next action set."}
            </p>
            {deal.nextActionDue && (
              <p className="font-mono text-xs text-[#595F56]">
                Target date: {formatDateShort(deal.nextActionDue)}
              </p>
            )}
          </section>

          <section className="border border-[#DDE0D7] bg-white rounded-xs">
            <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Stakeholders ({stakeholders.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowStkForm((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium underline"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showStkForm ? "Cancel" : "Add"}</span>
              </button>
            </div>

            {showStkForm && (
              <form
                onSubmit={handleAddStakeholder}
                className="p-4 border-b border-[#DDE0D7] bg-[#F7F7F2] space-y-2.5"
              >
                <div>
                  <label htmlFor="stk-name" className="block text-[11px] font-medium mb-0.5">
                    Name *
                  </label>
                  <input
                    id="stk-name"
                    required
                    value={stkName}
                    onChange={(e) => setStkName(e.target.value)}
                    className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 text-xs rounded-xs"
                  />
                </div>
                <div>
                  <label htmlFor="stk-role" className="block text-[11px] font-medium mb-0.5">
                    Role *
                  </label>
                  <input
                    id="stk-role"
                    required
                    value={stkRole}
                    onChange={(e) => setStkRole(e.target.value)}
                    className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 text-xs rounded-xs"
                  />
                </div>
                <div>
                  <label htmlFor="stk-influence" className="block text-[11px] font-medium mb-0.5">
                    Influence
                  </label>
                  <select
                    id="stk-influence"
                    value={stkInfluence}
                    onChange={(e) => setStkInfluence(e.target.value as StakeholderInfluence)}
                    className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 text-xs rounded-xs"
                  >
                    {STAKEHOLDER_INFLUENCES.map((inf) => (
                      <option key={inf} value={inf}>
                        {INFLUENCE_LABELS[inf]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="stk-email" className="block text-[11px] font-medium mb-0.5">
                    Email
                  </label>
                  <input
                    id="stk-email"
                    type="email"
                    value={stkEmail}
                    onChange={(e) => setStkEmail(e.target.value)}
                    className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 text-xs rounded-xs"
                  />
                </div>
                <div>
                  <label htmlFor="stk-notes" className="block text-[11px] font-medium mb-0.5">
                    Notes
                  </label>
                  <input
                    id="stk-notes"
                    value={stkNotes}
                    onChange={(e) => setStkNotes(e.target.value)}
                    className="w-full border border-[#DDE0D7] bg-white px-2.5 py-1.5 text-xs rounded-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingStk}
                  className="w-full border border-[#171916] bg-[#C7F36B] py-1.5 text-xs font-semibold rounded-xs"
                >
                  {addingStk ? "Saving…" : "Add Stakeholder"}
                </button>
              </form>
            )}

            {stakeholders.length === 0 ? (
              <p className="p-4 text-xs text-[#595F56]">No stakeholders added yet.</p>
            ) : (
              <ul className="divide-y divide-[#DDE0D7]">
                {stakeholders.map((stk) => (
                  <li key={stk.id} className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{stk.name}</span>
                      <span className="font-mono text-[10px] border border-[#DDE0D7] bg-[#EAECE5] px-1.5 py-0.5 rounded-xs">
                        {INFLUENCE_LABELS[stk.influence]}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#595F56]">{stk.role}</p>
                    {stk.notes && (
                      <p className="text-[11px] text-[#171916]">{stk.notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-[#DDE0D7] bg-white rounded-xs">
            <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
              <h2 className="text-sm font-semibold">Memory &amp; Deal Timeline</h2>
              <span className="font-mono text-[11px] text-[#595F56]">
                {memoryOps.length} ops
              </span>
            </div>
            {activity.length === 0 ? (
              <p className="p-4 text-xs text-[#595F56]">No activity logged yet.</p>
            ) : (
              <ul className="divide-y divide-[#DDE0D7] max-h-[26rem] overflow-y-auto">
                {activity.map((ev) => (
                  <li key={ev.id} className="p-3 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#171916] inline-flex items-center gap-1">
                        {ev.status === "success" && (
                          <CheckCircle2
                            className="h-3 w-3 text-[#237A52] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {ev.status === "error" && (
                          <AlertTriangle
                            className="h-3 w-3 text-[#C34B43] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {ev.title}
                      </span>
                    </div>
                    {ev.detail && (
                      <p className="text-[11px] text-[#595F56]">{ev.detail}</p>
                    )}
                    <p className="font-mono text-[10px] uppercase text-[#595F56]">
                      {ev.source} • {formatDateTime(ev.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
