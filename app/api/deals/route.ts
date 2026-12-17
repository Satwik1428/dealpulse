import { NextRequest, NextResponse } from "next/server";
import { createDeal, listDealsWithStats } from "@/lib/database/queries";
import { ensureDealBank } from "@/lib/hindsight/banks";
import { hasHindsightCredentials } from "@/lib/hindsight/client";
import { handleApiError } from "@/lib/utils/api-error";
import { createDealSchema } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const deals = listDealsWithStats({
      search: searchParams.get("search") ?? undefined,
      stage: searchParams.get("stage") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });
    return NextResponse.json({ deals });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createDealSchema.parse(body);

    const deal = createDeal({
      name: parsed.name,
      company: parsed.company,
      stage: parsed.stage,
      status: parsed.status,
      value: parsed.value,
      currency: parsed.currency,
      primaryContactName: parsed.primaryContactName,
      primaryContactEmail: parsed.primaryContactEmail,
      primaryContactRole: parsed.primaryContactRole,
      nextAction: parsed.nextAction,
      nextActionDue: parsed.nextActionDue ?? null,
      summary: parsed.summary,
    });

    let bankVerification: { verified: boolean; error: string | null } = {
      verified: false,
      error: null,
    };

    if (hasHindsightCredentials()) {
      try {
        await ensureDealBank(deal);
        bankVerification = { verified: true, error: null };
      } catch (bankErr) {
        bankVerification = {
          verified: false,
          error:
            bankErr instanceof Error
              ? bankErr.message
              : "Could not verify Hindsight bank right now.",
        };
      }
    }

    return NextResponse.json({ deal, bankVerification }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
