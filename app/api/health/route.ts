import { NextResponse } from "next/server";
import { isExternalLlmConfigured } from "@/lib/server/config/env";
import { checkHindsightHealth } from "@/lib/server/hindsight/health";
import { getDashboardSnapshot } from "@/lib/server/services/deal.service";

export async function GET() {
  const hindsight = await checkHindsightHealth();
  const snapshot = getDashboardSnapshot();
  return NextResponse.json({
    ok: true,
    database: {
      connected: true,
      dealsCount: snapshot.metrics.totalDeals,
    },
    hindsight,
    llm: {
      externalConfigured: isExternalLlmConfigured(),
    },
  });
}
