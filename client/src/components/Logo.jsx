export default function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-white shadow-sm"
        style={{ backgroundColor: 'var(--primary)', border: '2px solid var(--gold)' }}
      >
        S
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-bold text-sm sm:text-base tracking-tight" style={{ color: 'var(--primary)' }}>
            SKIPS Events
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            SKIPS University
          </div>
        </div>
      )}
    </div>
  );
}
