import { useId } from "react";

type BrandLogoProps = { compact?: boolean; className?: string; markSize?: number };

export function BrandLogo({ compact = false, className = "", markSize = 38 }: BrandLogoProps) {
  const gradientId = `core-aperture-${useId().replace(/:/g, "")}`;

  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      <svg
        aria-hidden="true"
        width={markSize}
        height={markSize}
        viewBox="0 0 100 100"
        fill="none"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradientId} x1="14" y1="14" x2="86" y2="86" gradientUnits="userSpaceOnUse">
            <stop stopColor="#12BDB5" />
            <stop offset=".52" stopColor="#087FEA" />
            <stop offset="1" stopColor="#1745D8" />
          </linearGradient>
        </defs>
        <g stroke={`url(#${gradientId})`} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M39 14H29C20.716 14 14 20.716 14 29V39" />
          <path d="M61 14H71C79.284 14 86 20.716 86 29V39" />
          <path d="M86 61V71C86 79.284 79.284 86 71 86H61" />
          <path d="M39 86H29C20.716 86 14 79.284 14 71V61" />
        </g>
        <path d="M50 33 67 50 50 67 33 50 50 33Z" fill={`url(#${gradientId})`} />
        <circle cx="50" cy="50" r="5.5" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="text-[13px] font-extrabold tracking-[.09em] text-[#1B2A41]">
          CORE
        </span>
      )}
    </span>
  );
}
