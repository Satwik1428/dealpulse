import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { IntelligenceWorkbench } from "@/components/intelligence/intelligence-workbench";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { checkHindsightHealth } from "@/lib/server/hindsight/health";
import { listDeals } from "@/lib/server/services/deal.service";
import { listInteractionsForDeal } from "@/lib/server/repositories/interactions.repository";
import { listRecommendationsForDeal } from "@/lib/server/repositories/memory-operations.repository";
import type { Interaction } from "@/types/interaction";
import type { RecommendationRecord } from "@/types/memory";

export const metadata: Metadata = {
  title: "Intelligence & Before/After",
  description:
    "Compare stateless vs Hindsight-memory recommendations side-by-side and run memory-grounded sales intelligence tools.",
};

async function IntelligenceContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ dealId?: string }>;
}) {
  await connection();
  const { dealId } = await searchParamsPromise;
  const [deals, health] = await Promise.all([
    Promise.resolve(listDeals()),
    checkHindsightHealth(),
  ]);

  const interactionsByDeal: Record<string, Interaction[]> = {};
  const recommendationsByDeal: Record<string, RecommendationRecord[]> = {};
  for (const deal of deals) {
    interactionsByDeal[deal.id] = listInteractionsForDeal(deal.id);
    recommendationsByDeal[deal.id] = listRecommendationsForDeal(deal.id, 10);
  }

  return (
    <WorkspaceShell
      title="Sales Intelligence & Before/After Proof"
      subtitle="Prove how persistent Hindsight deal memory transforms generic stateless responses into history-grounded strategy."
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
    >
      <IntelligenceWorkbench
        deals={deals}
        interactionsByDeal={interactionsByDeal}
        recommendationsByDeal={recommendationsByDeal}
        preselectedDealId={dealId}
        hindsightConfigured={health.configured}
      />
    </WorkspaceShell>
  );
}

export default function IntelligencePage({
  searchParams,
}: {
  searchParams: Promise<{ dealId?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <IntelligenceContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
