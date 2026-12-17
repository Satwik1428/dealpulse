import { NextRequest, NextResponse } from "next/server";
import { listMemoryOperations } from "@/lib/database/queries";
import { handleApiError } from "@/lib/utils/api-error";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dealId = searchParams.get("dealId") ?? undefined;
    const limit = Math.min(Number(searchParams.get("limit") ?? 40) || 40, 100);
    const operations = listMemoryOperations({ dealId, limit });
    return NextResponse.json({ operations });
  } catch (err) {
    return handleApiError(err);
  }
}
