import { NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/database/queries";
import { checkHindsightHealth } from "@/lib/hindsight/health";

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
  });
}
