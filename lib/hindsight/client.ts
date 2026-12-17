if (typeof window !== "undefined") {
  throw new Error("lib/hindsight/client must only be imported on the server.");
}

import { HindsightClient } from "@vectorize-io/hindsight-client";
import { HindsightServiceError } from "@/lib/hindsight/errors";

export const DEFAULT_HINDSIGHT_API_URL = "https://api.hindsight.vectorize.io";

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
  var __dealpulseHindsightUrl: string | undefined;
  var __dealpulseHindsightKeyPresent: boolean | undefined;
}

export function getHindsightApiUrl(): string {
  const configured = process.env.HINDSIGHT_API_URL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_HINDSIGHT_API_URL;
}

export function hasHindsightCredentials(): boolean {
  const key = process.env.HINDSIGHT_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

export function getHindsightClient(): HindsightClientLike {
  if (globalThis.__dealpulseHindsightClient) {
    return globalThis.__dealpulseHindsightClient;
  }

  const apiKey = process.env.HINDSIGHT_API_KEY?.trim();
  if (!apiKey) {
    throw new HindsightServiceError({
      operation: "config",
      code: "MISSING_CREDENTIALS",
      retryable: false,
      message:
        "HINDSIGHT_API_KEY is not configured. Add it to .env.local to enable live Hindsight memory operations.",
    });
  }

  const baseUrl = getHindsightApiUrl();
  const client = new HindsightClient({
    baseUrl,
    apiKey,
  });

  globalThis.__dealpulseHindsightClient = client;
  globalThis.__dealpulseHindsightUrl = baseUrl;
  globalThis.__dealpulseHindsightKeyPresent = true;
  return client;
}

export function setHindsightClientForTests(mockClient: HindsightClientLike | undefined): void {
  globalThis.__dealpulseHindsightClient = mockClient;
}
