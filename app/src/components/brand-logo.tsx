import type { CSSProperties } from "react";

type BrandLogoProps = { compact?: boolean; className?: string; markSize?: number; variant?: "light" | "dark" };

/** Canonical Core V5 logo. Use the symbol below 96px and the horizontal lockup otherwise. */
export function BrandLogo({ compact = false, className = "", markSize = 38, variant = "light" }: BrandLogoProps) {
  const src = compact ? (variant === "dark" ? "/core-symbol-dark.svg" : "/core-symbol.svg") : (variant === "dark" ? "/core-logo-dark.svg" : "/core-logo-light.svg");
  const style: CSSProperties = compact ? { width: markSize, height: markSize } : { width: markSize * 3, height: markSize };
  return <img src={src} alt="Core" className={`inline-block shrink-0 object-contain ${className}`} style={style} width={compact ? markSize : markSize * 3} height={markSize} />;
}
