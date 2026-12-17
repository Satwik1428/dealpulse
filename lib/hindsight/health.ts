import {
  getHindsightApiUrl,
  getHindsightClient,
  hasHindsightCredentials,
} from "@/lib/hindsight/client";
import { classifyHindsightError } from "@/lib/hindsight/errors";
import type { HindsightHealthStatus } from "@/types/memory";

export async function checkHindsightHealth(): Promise<HindsightHealthStatus> {
  const apiUrl = getHindsightApiUrl();
  const configured = hasHindsightCredentials();
  const checkedAt = new Date().toISOString();

  if (!configured) {
    return {
      configured: false,
      reachable: false,
      apiUrl,
      apiVersion: null,
      features: null,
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
      apiUrl,
      apiVersion: version.api_version ?? null,
      features: (version.features as Record<string, unknown>) ?? null,
      error: null,
      checkedAt,
    };
  } catch (err) {
    const classified = classifyHindsightError("health", err);
    return {
      configured: true,
      reachable: false,
      apiUrl,
      apiVersion: null,
      features: null,
      error: classified.message,
      checkedAt,
    };
  }
}
