type BrandLogoProps = {
  compact?: boolean;
  className?: string;
  markSize?: number;
};

export function BrandLogo({ compact = false, className = "", markSize = 38 }: BrandLogoProps) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-3 ${className}`}>
      <svg
        aria-hidden="true"
        width={markSize}
        height={markSize}
        viewBox="0 0 48 48"
        fill="none"
        className="shrink-0"
      >
        <path d="M7.5 21.5 13.1 10.8A8.5 8.5 0 0 1 20.6 6h22.1l-5.5 9.8a9 9 0 0 1-7.8 4.5H17.8c-4.1 0-7.8 2.1-10.3 5.5Z" fill="#4968E8" />
        <path d="M5.5 42 12 25.7a10.8 10.8 0 0 1 10-6.8h20.5l-6.1 11.5a10.2 10.2 0 0 1-9 5.4H19L14.9 42H5.5Z" fill="#36AFA0" />
        <path d="m22.5 42 4.8-9.1h12.1L34.7 42H22.5Z" fill="#4968E8" />
      </svg>
      {!compact && (
        <span className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-[13px] font-bold tracking-[-.035em] text-[#1B2A41]">Freelancer</span>
          <span className="text-[13px] font-bold tracking-[-.035em] text-[#4968E8]">OS</span>
        </span>
      )}
    </span>
  );
}
