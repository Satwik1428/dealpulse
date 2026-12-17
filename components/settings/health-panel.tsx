"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import type { HindsightHealthStatus } from "@/types/memory";
import { formatDateTime } from "@/lib/utils/format";

export function HealthPanel({
  initialHealth,
  dealsCount,
}: {
  initialHealth: HindsightHealthStatus;
  dealsCount: number;
}) {
  const router = useRouter();
  const [health, setHealth] = useState(initialHealth);
  const [checking, setChecking] = useState(false);

  async function recheck() {
    setChecking(true);
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      if (data.hindsight) {
        setHealth(data.hindsight);
      }
      router.refresh();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="border border-[#DDE0D7] bg-white p-5 rounded-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DDE0D7]">
          <div className="flex items-center gap-2">
            {health.reachable ? (
              <CheckCircle2 className="h-5 w-5 text-[#237A52]" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-[#C34B43]" aria-hidden="true" />
            )}
            <h2 className="text-base font-semibold">Hindsight Cloud Connection</h2>
          </div>
          <button
            type="button"
            onClick={recheck}
            disabled={checking}
            className="inline-flex items-center gap-1.5 border border-[#171916] bg-[#C7F36B] px-3.5 py-1.5 text-xs font-semibold rounded-xs hover:bg-[#b8e858] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{checking ? "Checking…" : "Re-verify Connection"}</span>
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Server Credential Status
            </dt>
            <dd className="mt-1 font-mono font-semibold">
              {health.configured ? "Configured (Server-only)" : "Missing in .env.local"}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Live Reachability
            </dt>
            <dd className="mt-1 font-mono font-semibold">
              {health.reachable
                ? `Connected (v${health.apiVersion ?? "ok"})`
                : "Not reachable"}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[11px] uppercase text-[#595F56]">
              Last Checked
            </dt>
            <dd className="mt-1 font-mono">{formatDateTime(health.checkedAt)}</dd>
          </div>
        </dl>

        {health.error && (
          <div
            role="alert"
            className="border border-[#C34B43]/40 bg-[#C34B43]/10 p-3 text-xs text-[#A13730] rounded-xs"
          >
            {health.error}
          </div>
        )}
      </section>

      <section className="border border-[#DDE0D7] bg-white p-5 rounded-xs space-y-3">
        <h2 className="text-base font-semibold">Server-Side Security &amp; Persistence</h2>
        <ul className="space-y-2 text-xs text-[#171916] list-disc pl-5">
          <li>
            <strong>Zero browser key exposure:</strong> All memory and LLM credentials
            stay exclusively on the server and are never exposed to client bundles or
            browser responses.
          </li>
          <li>
            <strong>Per-deal bank isolation:</strong> Every deal maps 1:1 to a deterministic
            bank ID (<code className="font-mono">dealpulse-deal-&lt;id&gt;</code>) resolved
            server-side.
          </li>
          <li>
            <strong>Relational database persistence:</strong> {dealsCount} deal record(s)
            are persisted server-side across reloads. Note: ephemeral serverless containers
            do not retain local database files across cold redeploys unless a persistent
            volume or managed database is attached.
          </li>
        </ul>
      </section>
    </div>
  );
}
