type BrandLogoProps = { compact?: boolean; className?: string; markSize?: number; };

export function BrandLogo({ compact = false, className = "", markSize = 38 }: BrandLogoProps) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      <svg aria-hidden="true" width={markSize} height={markSize} viewBox="0 0 48 48" fill="none" className="shrink-0">
        <defs><linearGradient id="core-mark-gradient" x1="7" y1="8" x2="42" y2="41" gradientUnits="userSpaceOnUse"><stop stopColor="#4968E8"/><stop offset="1" stopColor="#36AFA0"/></linearGradient></defs>
        <path d="M34.5 10H22C14.82 10 9 15.82 9 23v2c0 7.18 5.82 13 13 13h12.5" stroke="url(#core-mark-gradient)" strokeWidth="8" strokeLinecap="round"/>
        <path d="M34 10h3.5" stroke="#4968E8" strokeWidth="8" strokeLinecap="round"/>
        <circle cx="25" cy="24" r="4.25" fill="#1B2A41"/>
      </svg>
      {!compact && <span className="text-[13px] font-extrabold tracking-[.09em] text-[#1B2A41]">CORE</span>}
    </span>
  );
}
