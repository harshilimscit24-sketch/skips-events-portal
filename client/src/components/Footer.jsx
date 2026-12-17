export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto py-6 text-center text-xs text-slate-500">
      <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span className="font-semibold" style={{ color: 'var(--primary)' }}>
          SKIPS University, Ahmedabad
        </span>
        <span>SKIPS Events Portal &bull; Official Event Registration &amp; QR Ticketing</span>
      </div>
    </footer>
  );
}
