import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Brain,
  CheckCircle2,
  Clock,
  GitCompare,
} from "lucide-react";
import { SeedActionButton } from "@/components/dashboard/seed-action-button";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import {
  DealStageBadge,
  DealStatusBadge,
  IllustrativeBadge,
  MemorySyncBadge,
} from "@/components/ui/badges";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { getDashboardSnapshot } from "@/lib/database/queries";
import { checkHindsightHealth } from "@/lib/hindsight/health";
import {
  formatCurrency,
  formatDateShort,
  formatDateTime,
  INTERACTION_TYPE_LABELS,
} from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Overview",
  description:
    "DealPulse pipeline overview, pending follow-ups, and Hindsight memory operations.",
};

async function OverviewContent() {
  await connection();
  const [snapshot, health] = await Promise.all([
    Promise.resolve(getDashboardSnapshot()),
    checkHindsightHealth(),
  ]);

  const unsyncedTotal =
    snapshot.metrics.totalInteractions - snapshot.metrics.retainedInteractions;

  return (
    <WorkspaceShell
      title="Deal Intelligence Overview"
      subtitle="Monitor active opportunities, pending commitments, and live Hindsight memory synchronization across isolated per-deal banks."
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
      actions={
        <Link
          href="/intelligence"
          className="hidden sm:inline-flex items-center gap-1.5 border border-[#DDE0D7] bg-white px-3 py-1.5 text-xs font-medium text-[#171916] rounded-xs hover:bg-[#EAECE5] transition-colors"
        >
          <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Before / After</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Top Action & Illustrative Banner */}
        <div className="border border-[#DDE0D7] bg-[#EAECE5]/60 p-4 rounded-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider font-semibold text-[#171916]">
                Demo &amp; Memory Readiness
              </span>
              {snapshot.metrics.hasIllustrativeData && <IllustrativeBadge />}
            </div>
            <p className="text-xs text-[#595F56] max-w-2xl">
              {snapshot.metrics.totalDeals === 0
                ? "No deals exist yet. Seed three illustrative B2B deals (including the Helios Grid pricing & security acceptance scenario) or create a new deal."
                : "Seeded scenarios are clearly labeled as illustrative synthetic data. Interactions only show as Retained in Hindsight after confirmed API sync."}
            </p>
          </div>
          <SeedActionButton
            hasDeals={snapshot.metrics.totalDeals > 0}
            unsyncedCount={unsyncedTotal}
          />
        </div>

        {/* Key Metrics Strip */}
        <section aria-label="Pipeline and Memory Metrics">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#DDE0D7] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#DDE0D7] rounded-xs">
            <div className="p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Active Deals
              </dt>
              <dd className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-semibold tabular-nums">
                  {snapshot.metrics.activeDeals}
                </span>
                <span className="font-mono text-xs text-[#595F56]">
                  {formatCurrency(snapshot.metrics.pipelineValue)} pipeline
                </span>
              </dd>
            </div>

            <div className="p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Requiring Attention
              </dt>
              <dd className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-semibold tabular-nums text-[#A13730]">
                  {snapshot.metrics.dealsRequiringAttention}
                </span>
                <span className="font-mono text-xs text-[#595F56]">
                  at-risk or unsynced
                </span>
              </dd>
            </div>

            <div className="p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Pending Follow-ups
              </dt>
              <dd className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-semibold tabular-nums">
                  {snapshot.metrics.pendingFollowUps}
                </span>
                <span className="font-mono text-xs text-[#595F56]">
                  open commitments
                </span>
              </dd>
            </div>

            <div className="p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                Retained Memories
              </dt>
              <dd className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-semibold tabular-nums text-[#1D6644]">
                  {snapshot.metrics.retainedInteractions}
                  <span className="text-sm font-normal text-[#595F56]">
                    {" "}
                    / {snapshot.metrics.totalInteractions}
                  </span>
                </span>
                <span className="font-mono text-xs text-[#595F56]">
                  confirmed by Hindsight
                </span>
              </dd>
            </div>
          </dl>
        </section>

        {/* Active Deals Table */}
        <section className="border border-[#DDE0D7] bg-white rounded-xs">
          <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between gap-3">
            <h2 id="overview-deals-heading" className="text-sm font-semibold">
              Active Deals &amp; Isolated Memory Banks
            </h2>
            <Link
              href="/deals"
              className="text-xs font-medium text-[#171916] underline underline-offset-2"
            >
              Manage all deals →
            </Link>
          </div>

          {snapshot.deals.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#595F56]">
              No deals yet. Click &ldquo;Seed &amp; Retain Sample Deals&rdquo; above or{" "}
              <Link href="/deals" className="underline text-[#171916] font-medium">
                create a new deal
              </Link>
              .
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="overview-deals-heading"
              className="overflow-x-auto"
            >
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#DDE0D7] bg-[#EAECE5]/55 text-xs font-mono uppercase tracking-wider text-[#595F56]">
                    <th scope="col" className="py-2.5 px-4 font-medium">
                      Deal / Account
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium">
                      Stage &amp; Status
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium">
                      Value
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium">
                      Hindsight Bank
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium">
                      Memory Sync
                    </th>
                    <th scope="col" className="py-2.5 px-4 font-medium">
                      Next Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE0D7]">
                  {snapshot.deals.map((deal) => (
                    <tr
                      key={deal.id}
                      className="hover:bg-[#F7F7F2]/80 transition-colors align-top"
                    >
                      <td className="py-3 px-4">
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
                        <p className="mt-0.5 font-mono text-[11px] text-[#595F56]">
                          {deal.primaryContactName}
                        </p>
                      </td>
                      <td className="py-3 px-3 space-y-1.5">
                        <div>
                          <DealStageBadge stage={deal.stage} />
                        </div>
                        <div>
                          <DealStatusBadge status={deal.status} />
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs whitespace-nowrap">
                        {formatCurrency(deal.value, deal.currency)}
                      </td>
                      <td className="py-3 px-3">
                        <code className="font-mono text-[11px] bg-[#EAECE5] px-1.5 py-0.5 rounded-xs block w-fit">
                          {deal.hindsightBankId}
                        </code>
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#595F56]">
                          {deal.bankVerified ? (
                            <>
                              <CheckCircle2
                                className="h-3 w-3 text-[#237A52]"
                                aria-hidden="true"
                              />
                              Verified
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3 text-[#9A6314]" aria-hidden="true" />
                              Unverified
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs whitespace-nowrap">
                        <span
                          className={
                            deal.unsyncedInteractionCount > 0
                              ? "text-[#9A6314] font-semibold"
                              : "text-[#1D6644] font-semibold"
                          }
                        >
                          {deal.syncedInteractionCount}/{deal.interactionCount}
                        </span>{" "}
                        <span className="text-[#595F56]">retained</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#171916] max-w-xs">
                        <p className="line-clamp-2">{deal.nextAction || "—"}</p>
                        {deal.nextActionDue && (
                          <p className="mt-1 font-mono text-[11px] text-[#595F56]">
                            Due {formatDateShort(deal.nextActionDue)}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Split Grid: Recent Interactions & Memory Operations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="border border-[#DDE0D7] bg-white rounded-xs flex flex-col">
            <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
              <h2 className="text-sm font-semibold">Recent Sales Interactions</h2>
              <Link href="/interactions" className="text-xs underline">
                Log new →
              </Link>
            </div>
            {snapshot.recentInteractions.length === 0 ? (
              <p className="p-6 text-xs text-[#595F56]">
                No interactions logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#DDE0D7]">
                {snapshot.recentInteractions.map((item) => (
                  <li key={item.id} className="p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/deals/${item.dealId}`}
                        className="text-xs font-semibold text-[#171916] hover:underline"
                      >
                        {item.company} — {INTERACTION_TYPE_LABELS[item.interactionType]}
                      </Link>
                      <MemorySyncBadge status={item.memorySyncStatus} />
                    </div>
                    <p className="text-xs text-[#595F56] line-clamp-2">
                      {item.meetingNotes}
                    </p>
                    <p className="font-mono text-[11px] text-[#595F56]">
                      {item.contactName} • {formatDateShort(item.interactionDate)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-[#DDE0D7] bg-white rounded-xs flex flex-col">
            <div className="px-4 py-3 border-b border-[#DDE0D7] flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-1.5">
                <Brain className="h-4 w-4" aria-hidden="true" />
                <span>Recent Hindsight Memory Operations</span>
              </h2>
              <Link href="/memory" className="text-xs underline">
                Inspector →
              </Link>
            </div>
            {snapshot.recentMemoryOps.length === 0 ? (
              <div className="p-6 text-xs text-[#595F56] space-y-1">
                <p>No Hindsight operations have run yet.</p>
                <p>
                  Configure <code className="font-mono">HINDSIGHT_API_KEY</code> and
                  retain an interaction or run a recall query to see live telemetry.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#DDE0D7]">
                {snapshot.recentMemoryOps.map((op) => (
                  <li key={op.id} className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold uppercase">
                        {op.operationType}
                      </span>
                      <span
                        className={`font-mono text-[11px] px-1.5 py-0.5 border rounded-xs ${
                          op.status === "succeeded"
                            ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
                            : op.status === "failed" || op.status === "retry_required"
                              ? "border-[#C34B43]/35 bg-[#C34B43]/10 text-[#A13730]"
                              : "border-[#DDE0D7] bg-[#EAECE5] text-[#595F56]"
                        }`}
                      >
                        {op.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#171916] line-clamp-1">
                      {op.querySummary}
                    </p>
                    <p className="font-mono text-[11px] text-[#595F56]">
                      Bank: {op.bankId} • {formatDateTime(op.startedAt)}
                    </p>
                    {op.errorMessage && (
                      <p className="text-[11px] text-[#A13730] flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{op.errorMessage}</span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Pending Follow-ups & Latest Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="border border-[#DDE0D7] bg-white rounded-xs">
            <div className="px-4 py-3 border-b border-[#DDE0D7]">
              <h2 className="text-sm font-semibold">Pending Follow-ups &amp; Next Actions</h2>
            </div>
            {snapshot.pendingFollowUps.length === 0 ? (
              <p className="p-6 text-xs text-[#595F56]">No pending follow-ups.</p>
            ) : (
              <ul className="divide-y divide-[#DDE0D7]">
                {snapshot.pendingFollowUps.map((f) => (
                  <li key={f.dealId} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/deals/${f.dealId}`}
                        className="text-xs font-semibold hover:underline"
                      >
                        {f.company}
                      </Link>
                      <p className="mt-1 text-xs text-[#171916]">{f.nextAction}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#595F56] whitespace-nowrap">
                      {formatDateShort(f.nextActionDue)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-[#DDE0D7] bg-white rounded-xs">
            <div className="px-4 py-3 border-b border-[#DDE0D7]">
              <h2 className="text-sm font-semibold">Latest Workspace Activity</h2>
            </div>
            {snapshot.recentActivity.length === 0 ? (
              <p className="p-6 text-xs text-[#595F56]">No activity yet.</p>
            ) : (
              <ul className="divide-y divide-[#DDE0D7]">
                {snapshot.recentActivity.slice(0, 6).map((act) => (
                  <li key={act.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#171916]">{act.title}</p>
                      <p className="text-[11px] text-[#595F56] truncate">{act.detail}</p>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-[#595F56] whitespace-nowrap">
                      {act.source} • {formatDateTime(act.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <OverviewContent />
    </Suspense>
  );
}
