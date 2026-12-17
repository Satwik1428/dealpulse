"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Brain,
  GitCompare,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  DealStageBadge,
  DealStatusBadge,
  IllustrativeBadge,
} from "@/components/ui/badges";
import {
  DEAL_STAGES,
  DEAL_STATUSES,
  type DealStage,
  type DealStatus,
  type DealWithStats,
} from "@/types/deal";
import {
  formatCurrency,
  formatDateShort,
  STAGE_LABELS,
  STATUS_LABELS,
} from "@/lib/utils/format";

export function DealsDirectory({ initialDeals }: { initialDeals: DealWithStats[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const deals = initialDeals;
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Create Deal form state
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [stage, setStage] = useState<DealStage>("discovery");
  const [status, setStatus] = useState<DealStatus>("active");
  const [value, setValue] = useState("75000");
  const [currency, setCurrency] = useState("USD");
  const [primaryContactName, setPrimaryContactName] = useState("");
  const [primaryContactEmail, setPrimaryContactEmail] = useState("");
  const [primaryContactRole, setPrimaryContactRole] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals.filter((deal) => {
      if (stageFilter !== "all" && deal.stage !== stageFilter) return false;
      if (statusFilter !== "all" && deal.status !== statusFilter) return false;
      if (!q) return true;
      return (
        deal.name.toLowerCase().includes(q) ||
        deal.company.toLowerCase().includes(q) ||
        deal.primaryContactName.toLowerCase().includes(q) ||
        deal.hindsightBankId.toLowerCase().includes(q)
      );
    });
  }, [deals, search, stageFilter, statusFilter]);

  function openModal() {
    setFormError(null);
    dialogRef.current?.showModal();
  }

  function closeModal() {
    if (dialogRef.current) {
      dialogRef.current.close();
      dialogRef.current.returnValue = "";
    }
  }

  async function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          company,
          stage,
          status,
          value: Number(value) || 0,
          currency,
          primaryContactName,
          primaryContactEmail,
          primaryContactRole,
          nextAction,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not create deal.");
        return;
      }

      const created = data.deal as DealWithStats;
      setStatusMessage(
        data.bankVerification?.verified
          ? `Created ${created.company} and verified Hindsight bank ${created.hindsightBankId}.`
          : `Created ${created.company} with assigned bank ${created.hindsightBankId}.`,
      );

      setName("");
      setCompany("");
      setPrimaryContactName("");
      setPrimaryContactEmail("");
      setPrimaryContactRole("");
      setNextAction("");
      setSummary("");
      closeModal();
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="border border-[#237A52]/35 bg-[#237A52]/10 px-3.5 py-2 text-xs text-[#1D6644] rounded-xs"
        >
          {statusMessage}
        </p>
      )}

      {/* Search & Filter Toolbar */}
      <div className="border border-[#DDE0D7] bg-white p-4 rounded-xs flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <search className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="deal-search"
              className="block font-mono text-[11px] uppercase tracking-wider text-[#595F56] mb-1"
            >
              Search deals
            </label>
            <div className="relative">
              <Search
                className="h-3.5 w-3.5 text-[#595F56] absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="deal-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Company, contact, bank ID…"
                className="w-full border border-[#DDE0D7] bg-[#F7F7F2] pl-8 pr-3 py-2 text-sm rounded-xs min-h-[40px]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="deal-stage-filter"
              className="block font-mono text-[11px] uppercase tracking-wider text-[#595F56] mb-1"
            >
              Stage
            </label>
            <select
              id="deal-stage-filter"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[40px]"
            >
              <option value="all">All stages</option>
              {DEAL_STAGES.map((s) => (
                <option key={s} value={s}>
                  {STAGE_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="deal-status-filter"
              className="block font-mono text-[11px] uppercase tracking-wider text-[#595F56] mb-1"
            >
              Status
            </label>
            <select
              id="deal-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-[#DDE0D7] bg-[#F7F7F2] px-3 py-2 text-sm rounded-xs min-h-[40px]"
            >
              <option value="all">All statuses</option>
              {DEAL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </search>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center justify-center gap-2 border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] min-h-[40px] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Deal</span>
        </button>
      </div>

      {/* Deals Table */}
      <section className="border border-[#DDE0D7] bg-white rounded-xs">
        <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
          <h2 id="deals-directory-heading" className="text-sm font-semibold">
            Deals ({filtered.length})
          </h2>
          <span className="font-mono text-[11px] text-[#595F56]">
            1 isolated Hindsight bank per deal
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#595F56]">
            No deals match your current filters.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="deals-directory-heading"
            className="overflow-x-auto"
          >
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DDE0D7] bg-[#EAECE5]/60 font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                  <th scope="col" className="py-2.5 px-4 font-medium">
                    Account &amp; Deal
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium">
                    Stage / Status
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium">
                    Value
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium">
                    Bank &amp; Sync
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium">
                    Last Activity
                  </th>
                  <th scope="col" className="py-2.5 px-4 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE0D7]">
                {filtered.map((deal) => (
                  <tr key={deal.id} className="hover:bg-[#F7F7F2]/75 align-top">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/deals/${deal.id}`}
                          className="font-semibold text-[#171916] hover:underline inline-flex items-center gap-1"
                        >
                          <span>{deal.company}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        {deal.isIllustrative && <IllustrativeBadge />}
                      </div>
                      <p className="text-xs text-[#595F56]">{deal.name}</p>
                      <p className="mt-1 text-[11px] text-[#595F56]">
                        {deal.primaryContactName}
                        {deal.primaryContactRole ? ` • ${deal.primaryContactRole}` : ""}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 space-y-1.5">
                      <div>
                        <DealStageBadge stage={deal.stage} />
                      </div>
                      <div>
                        <DealStatusBadge status={deal.status} />
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs whitespace-nowrap">
                      {formatCurrency(deal.value, deal.currency)}
                    </td>
                    <td className="py-3.5 px-3">
                      <code className="font-mono text-[11px] bg-[#EAECE5] px-1.5 py-0.5 rounded-xs block w-fit">
                        {deal.hindsightBankId}
                      </code>
                      <p className="mt-1 font-mono text-[11px] text-[#595F56]">
                        {deal.syncedInteractionCount}/{deal.interactionCount} retained
                      </p>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-[#595F56] whitespace-nowrap">
                      {formatDateShort(deal.lastInteractionDate ?? deal.updatedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/memory?dealId=${deal.id}`}
                          className="inline-flex items-center gap-1 border border-[#DDE0D7] bg-[#F7F7F2] px-2.5 py-1 text-xs font-medium rounded-xs hover:bg-[#EAECE5]"
                        >
                          <Brain className="h-3 w-3" aria-hidden="true" />
                          <span>Memory</span>
                        </Link>
                        <Link
                          href={`/intelligence?dealId=${deal.id}`}
                          className="inline-flex items-center gap-1 border border-[#171916] bg-[#C7F36B] px-2.5 py-1 text-xs font-semibold rounded-xs hover:bg-[#b8e858]"
                        >
                          <GitCompare className="h-3 w-3" aria-hidden="true" />
                          <span>Compare</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Native <dialog> for New Deal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="new-deal-title"
        className="m-auto w-full max-w-xl border border-[#171916] bg-[#F7F7F2] text-[#171916] p-0 rounded-xs shadow-lg"
      >
        <div className="px-5 py-3.5 border-b border-[#DDE0D7] bg-[#EAECE5] flex items-center justify-between">
          <h1 id="new-deal-title" className="text-base font-semibold">
            Create New Deal &amp; Hindsight Bank
          </h1>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close create deal dialog"
            className="h-8 w-8 inline-flex items-center justify-center border border-[#DDE0D7] bg-white rounded-xs hover:bg-[#F7F7F2]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleCreateDeal} className="p-5 space-y-4">
          {formError && (
            <div
              role="alert"
              className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-3 text-xs text-[#A13730] rounded-xs"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-company" className="block text-xs font-medium mb-1">
                Company Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="new-company"
                name="company"
                required
                autoFocus
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Meridian Robotics"
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              />
            </div>

            <div>
              <label htmlFor="new-deal-name" className="block text-xs font-medium mb-1">
                Deal Title <span aria-hidden="true">*</span>
              </label>
              <input
                id="new-deal-name"
                name="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fleet Telemetry Expansion"
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="new-stage" className="block text-xs font-medium mb-1">
                Stage
              </label>
              <select
                id="new-stage"
                name="stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as DealStage)}
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="new-status"
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DealStatus)}
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              >
                {DEAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-value" className="block text-xs font-medium mb-1">
                Annual Value ({currency})
              </label>
              <div className="flex gap-1.5">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="border border-[#DDE0D7] bg-white px-2 py-2 text-xs rounded-xs min-h-[40px]"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </select>
                <input
                  id="new-value"
                  name="value"
                  type="number"
                  min={0}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="new-contact" className="block text-xs font-medium mb-1">
                Primary Contact <span aria-hidden="true">*</span>
              </label>
              <input
                id="new-contact"
                name="primaryContactName"
                required
                value={primaryContactName}
                onChange={(e) => setPrimaryContactName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              />
            </div>

            <div>
              <label htmlFor="new-contact-role" className="block text-xs font-medium mb-1">
                Role
              </label>
              <input
                id="new-contact-role"
                name="primaryContactRole"
                value={primaryContactRole}
                onChange={(e) => setPrimaryContactRole(e.target.value)}
                placeholder="VP Engineering"
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              />
            </div>

            <div>
              <label htmlFor="new-contact-email" className="block text-xs font-medium mb-1">
                Email
              </label>
              <input
                id="new-contact-email"
                name="primaryContactEmail"
                type="email"
                value={primaryContactEmail}
                onChange={(e) => setPrimaryContactEmail(e.target.value)}
                placeholder="jane@company.com"
                className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-next-action" className="block text-xs font-medium mb-1">
              Initial Next Action
            </label>
            <input
              id="new-next-action"
              name="nextAction"
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="e.g. Run discovery call on security and pricing constraints"
              className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs min-h-[40px]"
            />
          </div>

          <div>
            <label htmlFor="new-summary" className="block text-xs font-medium mb-1">
              Deal Context Summary
            </label>
            <textarea
              id="new-summary"
              name="summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full border border-[#DDE0D7] bg-white px-3 py-2 text-sm rounded-xs"
            />
          </div>

          <div className="pt-2 border-t border-[#DDE0D7] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeModal}
              className="border border-[#DDE0D7] bg-white px-4 py-2 text-xs font-medium rounded-xs hover:bg-[#EAECE5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="border border-[#171916] bg-[#C7F36B] px-4 py-2 text-xs font-semibold rounded-xs hover:bg-[#b8e858] disabled:opacity-60"
            >
              {submitting ? "Creating…" : "Create Deal"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
