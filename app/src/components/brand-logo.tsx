type BrandLogoProps = { compact?: boolean; className?: string; markSize?: number; };

export function BrandLogo({ compact = false, className = "", markSize = 38 }: BrandLogoProps) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      <svg aria-hidden="true" width={markSize} height={markSize} viewBox="0 0 100 100" fill="none" className="shrink-0">
        <defs>
          <linearGradient id="core-mark-gradient" x1="13" y1="16" x2="88" y2="86" gradientUnits="userSpaceOnUse">
            <stop stopColor="#12BDB5"/>
            <stop offset=".52" stopColor="#087FEA"/>
            <stop offset="1" stopColor="#1745D8"/>
          </linearGradient>
        </defs>
        <path d="M49 12 79 29Q91 36 84 49L76 54" stroke="url(#core-mark-gradient)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M49 12 20 29Q9 36 15 49V65Q15 76 26 82L49 94 76 79Q87 73 81 61" stroke="url(#core-mark-gradient)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="50" cy="53" r="12.5" fill="#1556E9"/>
      </svg>
      {!compact && <span className="text-[13px] font-extrabold tracking-[.09em] text-[#1B2A41]">CORE</span>}
    </span>
  );
}
