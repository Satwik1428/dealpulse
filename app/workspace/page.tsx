import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { WorkspaceSkeleton } from "@/components/ui/skeletons";
import { ChatWorkspace } from "@/components/workspace/chat-workspace";
import { checkHindsightHealth } from "@/lib/server/hindsight/health";
import { listInteractionsForDeal } from "@/lib/server/repositories/interactions.repository";
import { listMemoryOperations } from "@/lib/server/repositories/memory-operations.repository";
import { getDealChatHistory } from "@/lib/server/services/chat.service";
import { listDeals } from "@/lib/server/services/deal.service";

export const metadata: Metadata = {
  title: "Sales Chat & Memory Workspace",
  description:
    "Conversational DealPulse sales intelligence paired with a live Hindsight Memory Inspector.",
};

async function WorkspaceContent({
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

  const activeDeal =
    deals.find((d) => d.id === dealId) ??
    deals.find((d) => d.id === "deal-helios-grid") ??
    deals[0] ??
    null;

  const activeDealId = activeDeal?.id ?? "";
  const interactions = activeDealId ? listInteractionsForDeal(activeDealId) : [];
  const operations = activeDealId
    ? listMemoryOperations({ dealId: activeDealId, limit: 30 })
    : [];
  const messages = activeDealId ? getDealChatHistory(activeDealId) : [];

  return (
    <ChatWorkspace
      initialDeals={deals}
      initialDealId={activeDealId}
      initialInteractions={interactions}
      initialOperations={operations}
      initialMessages={messages}
      initialHealth={health}
    />
  );
}

export default function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ dealId?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><WorkspaceSkeleton /></div>}>
      <WorkspaceContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
