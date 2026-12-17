import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SeedActionButton } from "@/components/dashboard/seed-action-button";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { HealthPanel } from "@/components/settings/health-panel";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { checkHindsightHealth } from "@/lib/server/hindsight/health";
import { getDashboardSnapshot } from "@/lib/server/services/deal.service";

export const metadata: Metadata = {
  title: "Settings & Health",
  description:
    "Verify Hindsight Cloud configuration, SQLite persistence, and demo seed synchronization.",
};

async function SettingsContent() {
  await connection();
  const [snapshot, health] = await Promise.all([
    Promise.resolve(getDashboardSnapshot()),
    checkHindsightHealth(),
  ]);

  const unsynced =
    snapshot.metrics.totalInteractions - snapshot.metrics.retainedInteractions;

  return (
    <WorkspaceShell
      title="Settings & System Health"
      subtitle="Verify server-side Hindsight credentials, database persistence, and demo data synchronization."
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
    >
      <div className="space-y-6">
        <HealthPanel
          initialHealth={health}
          dealsCount={snapshot.metrics.totalDeals}
        />
        <section className="border border-[#DDE0D7] bg-white p-5 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">Seed &amp; Sync Workflow</h2>
            <p className="mt-1 text-xs text-[#595F56]">
              Idempotently populate the three illustrative deals and retain any unsynced
              interactions into their isolated Hindsight banks.
            </p>
          </div>
          <SeedActionButton
            hasDeals={snapshot.metrics.totalDeals > 0}
            unsyncedCount={unsynced}
          />
        </section>
      </div>
    </WorkspaceShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <SettingsContent />
    </Suspense>
  );
}
