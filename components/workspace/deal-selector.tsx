"use client";

import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  DEAL_STAGES,
  DEAL_STATUSES,
  type DealStage,
  type DealStatus,
  type DealWithStats,
} from "@/types/deal";
import { STAGE_LABELS, STATUS_LABELS } from "@/lib/utils/format";

export function DealSelector({
  deals,
  selectedDealId,
  onSelectDeal,
  onDealCreated,
}: {
  deals: DealWithStats[];
  selectedDealId: string;
  onSelectDeal: (dealId: string) => void;
  onDealCreated: (newDealId: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [company, setCompany] = useState("");
  const [name, setName] = useState("");
  const [stage, setStage] = useState<DealStage>("discovery");
  const [status, setStatus] = useState<DealStatus>("active");
  const [value, setValue] = useState("75000");
  const [primaryContactName, setPrimaryContactName] = useState("");
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openDialog() {
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (dialogRef.current) {
      dialogRef.current.close();
      dialogRef.current.returnValue = "";
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          name,
          stage,
          status,
          value: Number(value) || 0,
          currency: "USD",
          primaryContactName,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create deal.");
        return;
      }
      setCompany("");
      setName("");
      setPrimaryContactName("");
      setSummary("");
      closeDialog();
      onDealCreated(data.deal.id as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex items-center gap-2 min-w-0">
      <label htmlFor="workspace-deal-selector" className="visually-hidden">
        Active deal
      </label>
      <select
        id="workspace-deal-selector"
        value={selectedDealId}
        onChange={(e) => onSelectDeal(e.target.value)}
        className="max-w-[16rem] sm:max-w-[22rem] border border-[#DDE0D7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#171916] rounded-xs min-h-[36px] truncate"
      >
        {deals.length === 0 ? (
          <option value="">No deals yet</option>
        ) : (
          deals.map((d) => (
            <option key={d.id} value={d.id}>
              {d.company} — {d.name} ({d.syncedInteractionCount}/{d.interactionCount})
            </option>
          ))
        )}
      </select>

      <button
        type="button"
        onClick={openDialog}
        aria-label="Create new deal"
        className="inline-flex items-center gap-1 border border-[#171916] bg-[#C7F36B] px-2.5 py-1.5 text-xs font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] min-h-[36px] whitespace-nowrap"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">New Deal</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="quick-new-deal-title"
        className="m-auto w-full max-w-lg border border-[#171916] bg-[#F7F7F2] text-[#171916] p-0 rounded-xs shadow-lg"
      >
        <div className="px-4 py-3 border-b border-[#DDE0D7] bg-[#EAECE5] flex items-center justify-between">
          <h1 id="quick-new-deal-title" className="text-sm font-semibold">
            Create Deal &amp; Provision Isolated Bank
          </h1>
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Close dialog"
            className="h-7 w-7 inline-flex items-center justify-center border border-[#DDE0D7] bg-white rounded-xs"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="p-4 space-y-3 text-xs">
          {error && (
            <div
              role="alert"
              className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-2.5 text-[#A13730] rounded-xs"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="qd-company" className="block font-medium mb-1">
                Company *
              </label>
              <input
                id="qd-company"
                required
                autoFocus
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Meridian Robotics"
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs min-h-[38px]"
              />
            </div>
            <div>
              <label htmlFor="qd-name" className="block font-medium mb-1">
                Deal Title *
              </label>
              <input
                id="qd-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Telemetry Expansion"
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs min-h-[38px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="qd-stage" className="block font-medium mb-1">
                Stage
              </label>
              <select
                id="qd-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as DealStage)}
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs min-h-[38px]"
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="qd-status" className="block font-medium mb-1">
                Status
              </label>
              <select
                id="qd-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DealStatus)}
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs min-h-[38px]"
              >
                {DEAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="qd-value" className="block font-medium mb-1">
                Value (USD)
              </label>
              <input
                id="qd-value"
                type="number"
                min={0}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs min-h-[38px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="qd-contact" className="block font-medium mb-1">
              Primary Contact *
            </label>
            <input
              id="qd-contact"
              required
              value={primaryContactName}
              onChange={(e) => setPrimaryContactName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs min-h-[38px]"
            />
          </div>

          <div>
            <label htmlFor="qd-summary" className="block font-medium mb-1">
              Summary
            </label>
            <textarea
              id="qd-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full border border-[#DDE0D7] bg-white px-2.5 py-2 rounded-xs"
            />
          </div>

          <div className="pt-2 border-t border-[#DDE0D7] flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="border border-[#DDE0D7] bg-white px-3.5 py-1.5 rounded-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="border border-[#171916] bg-[#C7F36B] px-3.5 py-1.5 font-semibold rounded-xs"
            >
              {submitting ? "Creating…" : "Create Deal"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
