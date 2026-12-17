import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DealsDirectory } from "@/components/deals/deals-directory";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { listDealsWithStats } from "@/lib/database/queries";
import { checkHindsightHealth } from "@/lib/hindsight/health";

export const metadata: Metadata = {
  title: "Deals",
  description: "Search, filter, and manage B2B deals and their isolated Hindsight memory banks.",
};

async function DealsContent() {
  await connection();
  const [deals, health] = await Promise.all([
    Promise.resolve(listDealsWithStats()),
    checkHindsightHealth(),
  ]);

  return (
    <WorkspaceShell
      title="Deals Pipeline"
      subtitle="Every opportunity maintains its own isolated Hindsight memory bank to prevent cross-account leakage."
      hindsightConfigured={health.configured}
      hindsightReachable={health.reachable}
    >
      <DealsDirectory initialDeals={deals} />
    </WorkspaceShell>
  );
}

export default function DealsPage() {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <DealsContent />
    </Suspense>
  );
}
