export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2 select-none">
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="17" height="17" rx="3" stroke="#394455" strokeWidth="1.25" />
        <line x1="10" y1="4.5" x2="10" y2="7.5" stroke="#7EA9E8" strokeWidth="1.4" strokeLinecap="square" />
        <line x1="10" y1="12.5" x2="10" y2="15.5" stroke="#E6EDF5" strokeWidth="1.4" strokeLinecap="square" />
        <line x1="4.5" y1="10" x2="7.5" y2="10" stroke="#E6EDF5" strokeWidth="1.4" strokeLinecap="square" />
        <line x1="12.5" y1="10" x2="15.5" y2="10" stroke="#7EA9E8" strokeWidth="1.4" strokeLinecap="square" />
        <rect x="9" y="9" width="2" height="2" fill="#E6EDF5" />
      </svg>
      {!compact && (
        <span className="text-[14px] font-semibold tracking-[-0.025em] text-[#E6EDF5]">
          AdScope
        </span>
      )}
    </div>
  );
}
