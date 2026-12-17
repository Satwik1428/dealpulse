import "server-only";
import {
  getHindsightClient,
  hasHindsightCredentials,
} from "@/lib/server/hindsight/client";
import { classifyHindsightError } from "@/lib/server/hindsight/errors";
import type { HindsightHealthStatus } from "@/types/memory";

export async function checkHindsightHealth(): Promise<HindsightHealthStatus> {
  const configured = hasHindsightCredentials();
  const checkedAt = new Date().toISOString();

  if (!configured) {
    return {
      configured: false,
      reachable: false,
      apiVersion: null,
      error: "HINDSIGHT_API_KEY is not configured in .env.local.",
      checkedAt,
    };
  }

  try {
    const client = getHindsightClient();
    const version = await client.getVersion();
    return {
      configured: true,
      reachable: true,
      apiVersion: version.api_version ?? null,
      error: null,
      checkedAt,
    };
  } catch (err) {
    const classified = classifyHindsightError("health", err);
    return {
      configured: true,
      reachable: false,
      apiVersion: null,
      error: classified.message,
      checkedAt,
    };
  }
}
