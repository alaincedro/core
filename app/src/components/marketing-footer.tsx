import { BrandLogo } from "@/components/brand-logo";
import { footerLinkGroups } from "@/components/marketing-navigation";

export function MarketingFooter() {
  return (
    <footer className="bg-[var(--core-obsidian-void)] px-5 py-12 text-white sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 border-b border-white/15 pb-12 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]">
          <div className="max-w-sm">
            <a href="/" aria-label="CORE home" className="inline-flex"><BrandLogo variant="dark" markSize={34} /></a>
            <p className="mt-5 text-sm leading-7 text-white/65">To connect the people, plans, and work that move businesses forward.</p>
            <a href="/account" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white transition hover:text-[var(--core-color-accent)]">Open CORE <span aria-hidden="true">↗</span></a>
          </div>
          {footerLinkGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[.14em] text-white/45">{group.title}</h2>
              <nav className="mt-5 flex flex-col gap-3 text-sm text-white/75">
                {group.links.map((link) => <a key={link.href} href={link.href} className="hover:text-white">{link.label}</a>)}
              </nav>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CORE. All rights reserved.</p>
          <p>Everything runs from the Core.</p>
        </div>
      </div>
    </footer>
  );
}
