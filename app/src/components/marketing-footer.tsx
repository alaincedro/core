import { BrandLogo } from "@/components/brand-logo";

export function MarketingFooter() {
  return (
    <footer className="bg-[var(--core-obsidian-void)] px-5 py-12 text-white sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 border-b border-white/15 pb-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <a href="/" aria-label="Core home" className="inline-flex"><BrandLogo variant="dark" markSize={34} /></a>
            <p className="mt-5 text-sm leading-7 text-white/65">Everything runs from the Core. Keep client relationships, revenue, delivery and daily operations connected.</p>
            <a href="/account" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white transition hover:text-[#059669]">Open your workspace <span aria-hidden="true">↗</span></a>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[.14em] text-white/45">Product</h2>
            <nav className="mt-5 flex flex-col gap-3 text-sm text-white/75">
              <a href="/product" className="hover:text-white">Overview</a>
              <a href="/solutions" className="hover:text-white">Solutions</a>
              <a href="/pricing" className="hover:text-white">Plans and pricing</a>
            </nav>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[.14em] text-white/45">Learn</h2>
            <nav className="mt-5 flex flex-col gap-3 text-sm text-white/75">
              <a href="/resources" className="hover:text-white">Resources</a>
              <a href="/#workflow" className="hover:text-white">How it works</a>
              <a href="/#questions" className="hover:text-white">FAQs</a>
            </nav>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[.14em] text-white/45">Workspace</h2>
            <nav className="mt-5 flex flex-col gap-3 text-sm text-white/75">
              <a href="/account" className="hover:text-white">Sign in</a>
              <a href="/account?mode=register" className="hover:text-white">Create workspace</a>
            </nav>
          </div>
        </div>
        <div className="flex flex-col gap-3 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Core. All rights reserved.</p>
          <p>Built for focused client work.</p>
        </div>
      </div>
    </footer>
  );
}
