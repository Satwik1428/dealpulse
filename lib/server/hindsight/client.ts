import "server-only";
import { HindsightClient } from "@vectorize-io/hindsight-client";
import { getServerEnv } from "@/lib/server/config/env";
import { HindsightServiceError } from "@/lib/server/hindsight/errors";

export interface HindsightClientLike {
  getVersion: HindsightClient["getVersion"];
  getBankConfig: HindsightClient["getBankConfig"];
  createBank: HindsightClient["createBank"];
  deleteBank: HindsightClient["deleteBank"];
  retain: HindsightClient["retain"];
  recall: HindsightClient["recall"];
  reflect: HindsightClient["reflect"];
}

declare global {
  var __dealpulseHindsightClient: HindsightClientLike | undefined;
}

export function hasHindsightCredentials(): boolean {
  return Boolean(getServerEnv().HINDSIGHT_API_KEY);
}

export function getHindsightClient(): HindsightClientLike {
  if (globalThis.__dealpulseHindsightClient) {
    return globalThis.__dealpulseHindsightClient;
  }

  const env = getServerEnv();
  if (!env.HINDSIGHT_API_KEY) {
    throw new HindsightServiceError({
      operation: "config",
      code: "MISSING_CREDENTIALS",
      retryable: false,
      message:
        "HINDSIGHT_API_KEY is not configured. Add it to .env.local to enable live Hindsight memory operations.",
    });
  }

  const client = new HindsightClient({
    baseUrl: env.HINDSIGHT_API_URL,
    apiKey: env.HINDSIGHT_API_KEY,
  });

  globalThis.__dealpulseHindsightClient = client;
  return client;
}

export function setHindsightClientForTests(
  mockClient: HindsightClientLike | undefined,
): void {
  globalThis.__dealpulseHindsightClient = mockClient;
}
