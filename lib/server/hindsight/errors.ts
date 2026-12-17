import "server-only";
import { HindsightError } from "@vectorize-io/hindsight-client";

export type HindsightOperationName =
  | "config"
  | "health"
  | "bank"
  | "retain"
  | "recall"
  | "reflect";

export type HindsightErrorCode =
  | "MISSING_CREDENTIALS"
  | "AUTH_FAILED"
  | "BANK_NOT_FOUND"
  | "RATE_LIMITED"
  | "LLM_PROVIDER_REQUIRED"
  | "NETWORK_ERROR"
  | "API_ERROR";

export function sanitizeErrorMessage(raw: unknown): string {
  const message =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
        ? raw
        : "Unexpected Hindsight service error";

  return message
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/hs_[A-Za-z0-9._-]+/gi, "[REDACTED_KEY]")
    .replace(/sk-[A-Za-z0-9._-]+/gi, "[REDACTED_KEY]")
    .replace(/gsk_[A-Za-z0-9._-]+/gi, "[REDACTED_KEY]")
    .replace(/apiKey["']?\s*[:=]\s*["']?[^"'\s,}]+/gi, "apiKey=[REDACTED]")
    .slice(0, 400);
}

export class HindsightServiceError extends Error {
  readonly operation: HindsightOperationName;
  readonly code: HindsightErrorCode;
  readonly statusCode?: number;
  readonly retryable: boolean;

  constructor(params: {
    operation: HindsightOperationName;
    code: HindsightErrorCode;
    message: string;
    statusCode?: number;
    retryable?: boolean;
  }) {
    super(sanitizeErrorMessage(params.message));
    this.name = "HindsightServiceError";
    this.operation = params.operation;
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.retryable = params.retryable ?? false;
  }
}

export function classifyHindsightError(
  operation: HindsightOperationName,
  err: unknown,
): HindsightServiceError {
  if (err instanceof HindsightServiceError) {
    return err;
  }

  const rawMsg = sanitizeErrorMessage(err);
  const lower = rawMsg.toLowerCase();

  const statusCode =
    err instanceof HindsightError
      ? err.statusCode
      : typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : undefined;

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    lower.includes("unauthorized") ||
    lower.includes("invalid api key")
  ) {
    return new HindsightServiceError({
      operation,
      code: "AUTH_FAILED",
      statusCode: statusCode ?? 401,
      retryable: false,
      message:
        "Hindsight API authentication failed. Verify HINDSIGHT_API_KEY in .env.local.",
    });
  }

  if (statusCode === 404) {
    return new HindsightServiceError({
      operation,
      code: "BANK_NOT_FOUND",
      statusCode: 404,
      retryable: true,
      message: rawMsg || "Requested Hindsight memory bank was not found.",
    });
  }

  if (
    statusCode === 429 ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  ) {
    return new HindsightServiceError({
      operation,
      code: "RATE_LIMITED",
      statusCode: 429,
      retryable: true,
      message: "Hindsight rate limit reached. Retry shortly.",
    });
  }

  if (
    lower.includes("llm") &&
    (lower.includes("provider") ||
      lower.includes("api key") ||
      lower.includes("not configured"))
  ) {
    return new HindsightServiceError({
      operation,
      code: "LLM_PROVIDER_REQUIRED",
      statusCode,
      retryable: false,
      message: `Hindsight ${operation} requires an LLM provider configuration on the Hindsight service: ${rawMsg}`,
    });
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("econnrefused") ||
    lower.includes("etimedout") ||
    lower.includes("network")
  ) {
    return new HindsightServiceError({
      operation,
      code: "NETWORK_ERROR",
      statusCode,
      retryable: true,
      message: `Unable to reach Hindsight API during ${operation}: ${rawMsg}`,
    });
  }

  return new HindsightServiceError({
    operation,
    code: "API_ERROR",
    statusCode,
    retryable: statusCode !== undefined && statusCode >= 500,
    message: rawMsg || `Hindsight ${operation} operation failed.`,
  });
}
