"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Database, RefreshCw } from "lucide-react";

export function SeedActionButton({
  hasDeals,
  unsyncedCount,
}: {
  hasDeals: boolean;
  unsyncedCount: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "warning" | "error";
    message: string;
  } | null>(null);

  async function handleSeedAndSync() {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/memory/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncToHindsight: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          kind: "error",
          message: data.error || "Failed to seed scenarios.",
        });
        return;
      }

      const report = data.report;
      if (!report.hindsightConfigured) {
        setFeedback({
          kind: "warning",
          message: `Seeded ${report.dealsCreated} deal(s) & ${report.interactionsCreated} interaction(s) locally. HINDSIGHT_API_KEY is missing, so ${report.skippedSyncCount} interaction(s) remain marked "Not Retained".`,
        });
      } else if (report.failedCount > 0) {
        setFeedback({
          kind: "warning",
          message: `Retained ${report.retainedCount} interaction(s); ${report.failedCount} failed (${report.errors[0]?.error ?? "see Memory logs"}).`,
        });
      } else {
        setFeedback({
          kind: "success",
          message: `Workspace ready: ${report.dealsCreated} deal(s) created, ${report.retainedCount} interaction(s) confirmed retained in Hindsight.`,
        });
      }
      router.refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error while seeding.",
      });
    } finally {
      setLoading(false);
    }
  }

  const label = !hasDeals
    ? "Seed & Retain Sample Deals"
    : unsyncedCount > 0
      ? `Sync ${unsyncedCount} Pending Memory Item(s)`
      : "Verify Seed Scenarios";

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSeedAndSync}
        disabled={loading}
        className="inline-flex items-center gap-2 border border-[#171916] bg-white px-3.5 py-2 text-xs font-semibold text-[#171916] rounded-xs hover:bg-[#EAECE5] disabled:opacity-60 transition-colors"
      >
        {loading ? (
          <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{loading ? "Processing…" : label}</span>
      </button>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs px-3 py-2 border rounded-xs max-w-md ${
            feedback.kind === "success"
              ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
              : feedback.kind === "warning"
                ? "border-[#9A6314]/35 bg-[#9A6314]/10 text-[#7E4F0E]"
                : "border-[#C34B43]/40 bg-[#C34B43]/10 text-[#A13730]"
          }`}
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}
