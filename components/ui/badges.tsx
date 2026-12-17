import type { DealStage, DealStatus } from "@/types/deal";
import type { MemorySyncStatus } from "@/types/interaction";
import {
  STAGE_LABELS,
  STATUS_LABELS,
  SYNC_STATUS_LABELS,
} from "@/lib/utils/format";

export function DealStatusBadge({ status }: { status: DealStatus }) {
  const styles: Record<DealStatus, string> = {
    active: "border-[#237A52]/30 bg-[#237A52]/10 text-[#1D6644]",
    at_risk: "border-[#C34B43]/35 bg-[#C34B43]/10 text-[#A13730]",
    stalled: "border-[#9A6314]/35 bg-[#9A6314]/10 text-[#7E4F0E]",
    won: "border-[#237A52]/40 bg-[#C7F36B]/50 text-[#171916]",
    lost: "border-[#DDE0D7] bg-[#EAECE5] text-[#595F56]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-medium rounded-xs whitespace-nowrap ${styles[status]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          status === "at_risk"
            ? "bg-[#C34B43]"
            : status === "active" || status === "won"
              ? "bg-[#237A52]"
              : "bg-[#73796F]"
        }`}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function DealStageBadge({ stage }: { stage: DealStage }) {
  return (
    <span className="inline-flex items-center border border-[#DDE0D7] bg-[#EAECE5] px-2 py-0.5 font-mono text-[11px] text-[#171916] rounded-xs whitespace-nowrap">
      {STAGE_LABELS[stage]}
    </span>
  );
}

export function MemorySyncBadge({ status }: { status: MemorySyncStatus }) {
  const styles: Record<MemorySyncStatus, string> = {
    synced: "border-[#237A52]/35 bg-[#237A52]/10 text-[#1D6644]",
    processing: "border-[#171916]/30 bg-[#C7F36B]/45 text-[#171916]",
    pending: "border-[#DDE0D7] bg-[#EAECE5] text-[#595F56]",
    unsynced: "border-[#9A6314]/35 bg-[#9A6314]/10 text-[#7E4F0E]",
    failed: "border-[#C34B43]/40 bg-[#C34B43]/10 text-[#A13730]",
    retry_required: "border-[#C34B43]/40 bg-[#C34B43]/10 text-[#A13730]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px] font-medium rounded-xs whitespace-nowrap ${styles[status]}`}
    >
      {SYNC_STATUS_LABELS[status]}
    </span>
  );
}

export function IllustrativeBadge() {
  return (
    <span
      className="inline-flex items-center border border-[#DDE0D7] bg-[#F7F7F2] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#595F56] rounded-xs whitespace-nowrap"
      title="Illustrative synthetic scenario"
    >
      Illustrative
    </span>
  );
}
