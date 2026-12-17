import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { InteractionLogger } from "@/components/interactions/interaction-logger";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { listDealsWithStats, listRecentInteractions } from "@/lib/database/queries";
import { checkHindsightHealth } from "@/lib/hindsight/health";

export const metadata: Metadata = {
  title: "Interactions",
  description:
    "Log B2B sales interactions and retain structured context into per-deal Hindsight memory banks.",
};

async function InteractionsContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ dealId?: string }>;
}) {
  await connection();
  const { dealId } = await searchParamsPromise;
  const [deals, interactions, health] = await Promise.all([
    Promise.resolve(listDealsWithStats()),
    Promise.resolve(listRecentInteractions(20)),
    checkHindsightHealth(),
  ]);

  return (
    <WorkspaceShell
      title="Interaction Logger"
      subtitle="Persist structured meeting notes in SQLite and confirm Hindsight memory retention per deal."
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
    >
      <InteractionLogger
        deals={deals}
        initialInteractions={interactions}
        preselectedDealId={dealId}
      />
    </WorkspaceShell>
  );
}

export default function InteractionsPage({
  searchParams,
}: {
  searchParams: Promise<{ dealId?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <InteractionsContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
