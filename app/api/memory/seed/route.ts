import { NextRequest, NextResponse } from "next/server";
import { seedDemoScenarios } from "@/data/seed-deals";
import { handleApiError } from "@/lib/utils/api-error";

export async function POST(request: NextRequest) {
  try {
    let syncToHindsight = true;
    try {
      const body = (await request.json()) as { syncToHindsight?: boolean };
      if (typeof body.syncToHindsight === "boolean") {
        syncToHindsight = body.syncToHindsight;
      }
    } catch {
      // Optional JSON body
    }

    const report = await seedDemoScenarios({ syncToHindsight });
    return NextResponse.json({ ok: true, report });
  } catch (err) {
    return handleApiError(err);
  }
}
