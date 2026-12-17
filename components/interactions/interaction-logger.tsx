"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Send,
} from "lucide-react";
import { MemorySyncBadge } from "@/components/ui/badges";
import type { DealWithStats } from "@/types/deal";
import {
  INTERACTION_TYPES,
  type InteractionType,
  type InteractionWithDeal,
} from "@/types/interaction";
import { formatDateShort, INTERACTION_TYPE_LABELS } from "@/lib/utils/format";

export function InteractionLogger({
  deals,
  initialInteractions,
  preselectedDealId,
}: {
  deals: DealWithStats[];
  initialInteractions: InteractionWithDeal[];
  preselectedDealId?: string;
}) {
  const router = useRouter();
  const defaultDeal =
    deals.find((d) => d.id === preselectedDealId) ?? deals[0] ?? null;

  const interactions = initialInteractions;
  const [dealId, setDealId] = useState(defaultDeal?.id ?? "");
  const [contactName, setContactName] = useState(
    defaultDeal?.primaryContactName ?? "",
  );
  const [interactionType, setInteractionType] =
    useState<InteractionType>("pricing_call");
  const [interactionDate, setInteractionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [meetingNotes, setMeetingNotes] = useState("");
  const [objections, setObjections] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [pricingRequirements, setPricingRequirements] = useState("");
  const [stakeholderInfo, setStakeholderInfo] = useState("");
  const [commitments, setCommitments] = useState("");
  const [outcome, setOutcome] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [syncToHindsight, setSyncToHindsight] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<{
    savedLocally: boolean;
    retainedInHindsight: boolean;
    interactionId?: string;
    bankId?: string;
    error?: string | null;
  } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleDealChange(nextId: string) {
    setDealId(nextId);
    const selected = deals.find((d) => d.id === nextId);
    if (selected) {
      setContactName(selected.primaryContactName);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError(null);
    setSubmissionResult(null);

    if (!dealId) {
      setValidationError("Please select a deal before logging an interaction.");
      return;
    }
    if (meetingNotes.trim().length < 10) {
      setValidationError("Meeting notes must be at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId,
          contactName,
          interactionType,
          interactionDate,
          meetingNotes,
          objections,
          competitors,
          pricingRequirements,
          stakeholderInfo,
          commitments,
          outcome,
          nextAction,
          followUpDate: followUpDate || null,
          syncToHindsight,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setValidationError(data.error || "Could not save interaction.");
        return;
      }

      const dealObj = deals.find((d) => d.id === dealId);
      const createdId = data.interaction.id as string;

      const retained = Boolean(data.hindsight?.retained);
      setSubmissionResult({
        savedLocally: true,
        retainedInHindsight: retained,
        interactionId: createdId,
        bankId: data.hindsight?.bankId ?? dealObj?.hindsightBankId,
        error: data.hindsight?.error ?? null,
      });

      // Only clear text fields when both save and requested sync succeeded (or sync wasn't requested).
      // Preserve notes if Hindsight retention failed so the user never loses context!
      if (retained || !syncToHindsight) {
        setMeetingNotes("");
        setObjections("");
        setCompetitors("");
        setPricingRequirements("");
        setStakeholderInfo("");
        setCommitments("");
        setOutcome("");
        setNextAction("");
        setFollowUpDate("");
      }

      router.refresh();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRetryRetain(interactionId: string) {
    setRetryingId(interactionId);
    setValidationError(null);
    try {
      const res = await fetch(`/api/interactions/${interactionId}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmissionResult({
          savedLocally: true,
          retainedInHindsight: false,
          interactionId,
          error: data.error || "Retry failed.",
        });
        router.refresh();
        return;
      }

      setSubmissionResult({
        savedLocally: true,
        retainedInHindsight: true,
        interactionId,
        bankId: data.hindsight?.bankId,
        error: null,
      });
      router.refresh();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRetryingId(null);
    }
  }

  if (deals.length === 0) {
    return (
      <div className="border border-[#DDE0D7] bg-white p-8 rounded-xs text-center space-y-3">
        <p className="text-sm font-medium">No deals exist yet.</p>
        <p className="text-xs text-[#595F56]">
          Create a deal or seed the three sample deals in the Overview first.
        </p>
        <Link
          href="/workspace"
          className="inline-flex items-center border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold rounded-xs"
        >
          Go to Overview
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left 7 cols: Form */}
      <section className="lg:col-span-7 border border-[#DDE0D7] bg-white p-5 rounded-xs">
        <h2 className="text-base font-semibold pb-3 border-b border-[#DDE0D7]">
          Record Sales Interaction
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {validationError && (
            <div
              role="alert"
              className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-3 text-xs text-[#A13730] rounded-xs"
            >
              {validationError}
            </div>
          )}

          {submissionResult && (
            <div
              role="status"
              aria-live="polite"
              className={`border p-3.5 rounded-xs text-xs space-y-1.5 ${
                submissionResult.retainedInHindsight
                  ? "border-[#237A52]/40 bg-[#237A52]/10 text-[#1D6644]"
                  : "border-[#9A6314]/40 bg-[#9A6314]/10 text-[#7E4F0E]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {submissionResult.retainedInHindsight ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  1. Application Database: Saved • 2. Hindsight Memory:{" "}
                  {submissionResult.retainedInHindsight
                    ? `Retained in ${submissionResult.bankId}`
                    : syncToHindsight
                      ? "Retain Failed (Marked Retry Required)"
                      : "Skipped (Marked Not Retained)"}
                </span>
              </div>
              {submissionResult.error && (
                <p className="font-mono text-[11px]">{submissionResult.error}</p>
              )}
              {!submissionResult.retainedInHindsight && submissionResult.interactionId && (
                <button
                  type="button"
                  onClick={() => handleRetryRetain(submissionResult.interactionId!)}
                  className="mt-1 inline-flex items-center gap-1 border border-[#171916] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#171916] rounded-xs"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Retry Hindsight Retain</span>
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-deal" className="block text-xs font-medium mb-1">
                Deal <span aria-hidden="true">*</span>
              </label>
              <select
                id="int-deal"
                name="dealId"
                required
                value={dealId}
                onChange={(e) => handleDealChange(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[42px]"
              >
                {deals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.company} — {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-contact" className="block text-xs font-medium mb-1">
                Contact <span aria-hidden="true">*</span>
              </label>
              <input
                id="int-contact"
                name="contactName"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[42px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-type" className="block text-xs font-medium mb-1">
                Interaction Type <span aria-hidden="true">*</span>
              </label>
              <select
                id="int-type"
                name="interactionType"
                value={interactionType}
                onChange={(e) => setInteractionType(e.target.value as InteractionType)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[42px]"
              >
                {INTERACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {INTERACTION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-date" className="block text-xs font-medium mb-1">
                Interaction Date <span aria-hidden="true">*</span>
              </label>
              <input
                id="int-date"
                name="interactionDate"
                type="date"
                required
                value={interactionDate}
                onChange={(e) => setInteractionDate(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[42px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="int-notes" className="block text-xs font-medium mb-1">
              Meeting Notes / Transcript Summary <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="int-notes"
              name="meetingNotes"
              required
              rows={4}
              value={meetingNotes}
              onChange={(e) => setMeetingNotes(e.target.value)}
              aria-describedby="int-notes-hint"
              placeholder="Capture what the prospect asked, pushed back on, or agreed to..."
              className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs"
            />
            <p id="int-notes-hint" className="mt-1 text-[11px] text-[#595F56]">
              Retained verbatim plus structured fields in this deal&apos;s isolated Hindsight bank.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-objections" className="block text-xs font-medium mb-1">
                Objections Raised
              </label>
              <textarea
                id="int-objections"
                name="objections"
                rows={2}
                value={objections}
                onChange={(e) => setObjections(e.target.value)}
                placeholder="e.g. Budget capped at $165k; needs SOC 2 Type II"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs"
              />
            </div>

            <div>
              <label htmlFor="int-pricing" className="block text-xs font-medium mb-1">
                Pricing &amp; Budget Requirements
              </label>
              <textarea
                id="int-pricing"
                name="pricingRequirements"
                rows={2}
                value={pricingRequirements}
                onChange={(e) => setPricingRequirements(e.target.value)}
                placeholder="e.g. 40 starter seats, Net-45 terms"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-competitors" className="block text-xs font-medium mb-1">
                Competitors Mentioned
              </label>
              <input
                id="int-competitors"
                name="competitors"
                value={competitors}
                onChange={(e) => setCompetitors(e.target.value)}
                placeholder="e.g. Snowflake Cortex, Databricks"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs min-h-[40px]"
              />
            </div>

            <div>
              <label htmlFor="int-stakeholders" className="block text-xs font-medium mb-1">
                Stakeholder Information
              </label>
              <input
                id="int-stakeholders"
                name="stakeholderInfo"
                value={stakeholderInfo}
                onChange={(e) => setStakeholderInfo(e.target.value)}
                placeholder="e.g. CISO Arjun holds security sign-off"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs min-h-[40px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="int-commitments" className="block text-xs font-medium mb-1">
                Commitments &amp; Promises
              </label>
              <textarea
                id="int-commitments"
                name="commitments"
                rows={2}
                value={commitments}
                onChange={(e) => setCommitments(e.target.value)}
                placeholder="e.g. Promised sandbox access by Friday"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs"
              />
            </div>

            <div>
              <label htmlFor="int-outcome" className="block text-xs font-medium mb-1">
                Interaction Outcome
              </label>
              <textarea
                id="int-outcome"
                name="outcome"
                rows={2}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="e.g. Proposal paused until security checklist cleared"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="int-next-action" className="block text-xs font-medium mb-1">
                Next Action
              </label>
              <input
                id="int-next-action"
                name="nextAction"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="e.g. Send revised 40-seat proposal"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs min-h-[40px]"
              />
            </div>
            <div>
              <label htmlFor="int-followup" className="block text-xs font-medium mb-1">
                Follow-up Date (Optional)
              </label>
              <input
                id="int-followup"
                name="followUpDate"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-xs rounded-xs min-h-[40px]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#DDE0D7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                id="int-sync-hindsight"
                type="checkbox"
                checked={syncToHindsight}
                onChange={(e) => setSyncToHindsight(e.target.checked)}
                className="h-4 w-4 accent-[#171916]"
              />
              <label htmlFor="int-sync-hindsight" className="text-xs font-medium">
                Immediately retain in Hindsight deal bank
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 border border-[#171916] bg-[#C7F36B] px-5 py-2.5 text-xs font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] disabled:opacity-60"
            >
              {submitting ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{submitting ? "Saving & Retaining…" : "Save & Retain Interaction"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Right 5 cols: Recent Interactions & Sync Queue */}
      <section className="lg:col-span-5 border border-[#DDE0D7] bg-white rounded-xs flex flex-col">
        <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-1.5">
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>Recent Interactions &amp; Sync Status</span>
          </h2>
          <span className="font-mono text-[11px] text-[#595F56]">
            {interactions.length} shown
          </span>
        </div>

        {interactions.length === 0 ? (
          <p className="p-6 text-xs text-[#595F56]">No interactions recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#DDE0D7]">
            {interactions.map((item) => (
              <li key={item.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/deals/${item.dealId}`}
                    className="text-xs font-semibold hover:underline"
                  >
                    {item.company}
                  </Link>
                  <MemorySyncBadge status={item.memorySyncStatus} />
                </div>

                <p className="font-mono text-[11px] text-[#595F56]">
                  {INTERACTION_TYPE_LABELS[item.interactionType]} •{" "}
                  {formatDateShort(item.interactionDate)} • {item.contactName}
                </p>

                <p className="text-xs text-[#171916] line-clamp-3">
                  {item.meetingNotes}
                </p>

                {item.lastSyncError && (
                  <p className="font-mono text-[11px] text-[#A13730]">
                    {item.lastSyncError}
                  </p>
                )}

                {item.memorySyncStatus !== "synced" && (
                  <button
                    type="button"
                    onClick={() => handleRetryRetain(item.id)}
                    disabled={retryingId === item.id}
                    className="inline-flex items-center gap-1 border border-[#171916] bg-[#F7F7F2] px-2.5 py-1 text-[11px] font-medium rounded-xs hover:bg-[#EAECE5] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${
                        retryingId === item.id ? "animate-spin" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {retryingId === item.id ? "Retaining…" : "Retry Hindsight Retain"}
                    </span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
