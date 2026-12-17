import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DealDetailWorkspace } from "@/components/deals/deal-detail-workspace";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { checkHindsightHealth } from "@/lib/server/hindsight/health";
import { getDealWorkspaceData } from "@/lib/server/services/deal.service";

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
  const workspace = getDealWorkspaceData(id);
  if (!workspace) {
    notFound();
  }

  const health = await checkHindsightHealth();
  const { deal, stakeholders, interactions, memoryOperations: memoryOps, activity } =
    workspace;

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
