export function WorkspaceSkeleton({ label = "Loading workspace data…" }: { label?: string }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label={label}>
      <p className="visually-hidden" role="status">
        {label}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="border border-[#DDE0D7] bg-[#EAECE5]/50 p-4 rounded-xs h-24 animate-pulse"
          />
        ))}
      </div>
      <div className="border border-[#DDE0D7] bg-[#EAECE5]/40 p-6 rounded-xs h-64 animate-pulse" />
    </div>
  );
}
