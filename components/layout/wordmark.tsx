import Link from "next/link";

export function DealPulseWordmark({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 text-[#171916] hover:opacity-85 transition-opacity"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-7 w-7 items-center justify-center border border-[#171916] bg-[#C7F36B] rounded-xs"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="#171916" strokeWidth="1.75">
          <path d="M2.5 11.5h3.2l2-5.5 3.1 8 2.2-4.5h4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-semibold tracking-tight text-base leading-none">
          DealPulse
        </span>
        {!compact && (
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#595F56] border border-[#DDE0D7] bg-[#EAECE5] px-1.5 py-0.5 rounded-xs">
            Memory OS
          </span>
        )}
      </span>
    </Link>
  );
}
