import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { MemoryInspector } from "@/components/memory/memory-inspector";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import {
  listDealsWithStats,
  listInteractionsForDeal,
  listMemoryOperations,
} from "@/lib/database/queries";
import { checkHindsightHealth } from "@/lib/hindsight/health";
import type { Interaction } from "@/types/interaction";
import type { MemoryOperation } from "@/types/memory";

export const metadata: Metadata = {
  title: "Memory Inspector",
  description:
    "Inspect isolated Hindsight memory banks, run manual recall queries, and audit memory operations per deal.",
};

async function MemoryInspectorContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ dealId?: string }>;
}) {
  await connection();
  const { dealId } = await searchParamsPromise;
  const [deals, health] = await Promise.all([
    Promise.resolve(listDealsWithStats()),
    checkHindsightHealth(),
  ]);

  const interactionsByDeal: Record<string, Interaction[]> = {};
  const operationsByDeal: Record<string, MemoryOperation[]> = {};

  for (const deal of deals) {
    interactionsByDeal[deal.id] = listInteractionsForDeal(deal.id);
    operationsByDeal[deal.id] = listMemoryOperations({ dealId: deal.id, limit: 30 });
  }

  return (
    <WorkspaceShell
      title="Memory Intelligence Inspector"
      subtitle="Inspect Hindsight bank identifiers, query raw deal memories, and verify retain/recall/reflect audit logs."
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
    >
      <MemoryInspector
        deals={deals}
        interactionsByDeal={interactionsByDeal}
        operationsByDeal={operationsByDeal}
        preselectedDealId={dealId}
        hindsightConfigured={health.configured}
        hindsightReachable={health.reachable}
      />
    </WorkspaceShell>
  );
}

export default function MemoryPage({
  searchParams,
}: {
  searchParams: Promise<{ dealId?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <MemoryInspectorContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
