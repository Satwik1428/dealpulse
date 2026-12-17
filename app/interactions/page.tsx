import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { InteractionLogger } from "@/components/interactions/interaction-logger";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { checkHindsightHealth } from "@/lib/server/hindsight/health";
import { listDeals } from "@/lib/server/services/deal.service";
import { getRecentInteractions } from "@/lib/server/services/interaction.service";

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
    Promise.resolve(listDeals()),
    Promise.resolve(getRecentInteractions(20)),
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
