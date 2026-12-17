"use client";

import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import type { DealWithStats } from "@/types/deal";
import type { MemoryOperation } from "@/types/memory";
import { formatDateTime } from "@/lib/utils/format";

export function MemoryOperationStatus({
  deal,
  operations,
  hindsightConfigured,
  hindsightReachable,
}: {
  deal: DealWithStats;
  operations: MemoryOperation[];
  hindsightConfigured: boolean;
  hindsightReachable: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="border border-[#DDE0D7] bg-[#F7F7F2] p-3.5 rounded-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
            Active Memory Bank
          </span>
          <span
            className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px] rounded-xs ${
              hindsightReachable
                ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
                : "border-[#C34B43]/35 bg-[#C34B43]/10 text-[#A13730]"
            }`}
          >
            {hindsightReachable ? (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            )}
            <span>
              {hindsightReachable
                ? "Live Connected"
                : hindsightConfigured
                  ? "Unreachable"
                  : "Credentials Missing"}
            </span>
          </span>
        </div>

        <code className="block font-mono text-xs font-semibold bg-white border border-[#DDE0D7] px-2.5 py-1.5 rounded-xs break-all">
          {deal.hindsightBankId}
        </code>

        <dl className="grid grid-cols-2 gap-2.5 text-[11px]">
          <div>
            <dt className="font-mono uppercase text-[#595F56]">Last Retain</dt>
            <dd className="mt-0.5 font-mono text-[#171916]">
              {deal.lastRetainAt ? formatDateTime(deal.lastRetainAt) : "Not yet retained"}
            </dd>
          </div>
          <div>
            <dt className="font-mono uppercase text-[#595F56]">Last Recall</dt>
            <dd className="mt-0.5 font-mono text-[#171916]">
              {deal.lastRecallAt ? formatDateTime(deal.lastRecallAt) : "Not yet queried"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Operation Timeline */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#595F56] flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Memory Operation Timeline ({operations.length})</span>
          </h3>
        </div>

        {operations.length === 0 ? (
          <p className="border border-[#DDE0D7] bg-[#F7F7F2] p-3 text-xs text-[#595F56] rounded-xs">
            No Hindsight operations logged for this deal yet.
          </p>
        ) : (
          <ul className="divide-y divide-[#DDE0D7] border border-[#DDE0D7] bg-white rounded-xs max-h-56 overflow-y-auto">
            {operations.slice(0, 12).map((op) => (
              <li key={op.id} className="p-2.5 text-[11px] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold uppercase text-[#171916]">
                    {op.operationType}
                  </span>
                  <span
                    className={`font-mono px-1.5 py-0.5 border rounded-xs text-[10px] ${
                      op.status === "succeeded"
                        ? "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]"
                        : op.status === "failed" || op.status === "retry_required"
                          ? "border-[#C34B43]/35 bg-[#C34B43]/10 text-[#A13730]"
                          : "border-[#DDE0D7] bg-[#EAECE5] text-[#595F56]"
                    }`}
                  >
                    {op.status}
                  </span>
                </div>
                <p className="text-[#171916] line-clamp-1">{op.querySummary}</p>
                <p className="font-mono text-[10px] text-[#595F56]">
                  {formatDateTime(op.startedAt)}
                </p>
                {op.errorMessage && (
                  <p className="font-mono text-[10px] text-[#A13730]">
                    {op.errorMessage}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
