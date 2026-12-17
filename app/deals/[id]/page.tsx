import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DealDetailWorkspace } from "@/components/deals/deal-detail-workspace";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import {
  getDealById,
  listActivityEvents,
  listInteractionsForDeal,
  listMemoryOperations,
  listStakeholdersForDeal,
} from "@/lib/database/queries";
import { checkHindsightHealth } from "@/lib/hindsight/health";

export const metadata: Metadata = {
  title: "Deal Workspace",
  description:
    "Contextual deal workspace with stakeholders, interaction history, and isolated Hindsight memory.",
};

async function DealDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await paramsPromise;
  const deal = getDealById(id);
  if (!deal) {
    notFound();
  }

  const [stakeholders, interactions, memoryOps, activity, health] =
    await Promise.all([
      Promise.resolve(listStakeholdersForDeal(id)),
      Promise.resolve(listInteractionsForDeal(id)),
      Promise.resolve(listMemoryOperations({ dealId: id, limit: 30 })),
      Promise.resolve(listActivityEvents({ dealId: id, limit: 40 })),
      checkHindsightHealth(),
    ]);

  return (
    <WorkspaceShell
      title={`${deal.company} — ${deal.name}`}
      subtitle={`Dedicated Hindsight bank: ${deal.hindsightBankId}`}
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
    >
      <DealDetailWorkspace
        initialDeal={deal}
        initialStakeholders={stakeholders}
        initialInteractions={interactions}
        initialMemoryOps={memoryOps}
        initialActivity={activity}
      />
    </WorkspaceShell>
  );
}

export default function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <DealDetailContent paramsPromise={params} />
    </Suspense>
  );
}
