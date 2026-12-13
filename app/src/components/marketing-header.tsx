import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type MarketingHeaderProps = { activePath?: string };

const productLinks = [
  { title: "Overview", description: "See how CORE connects the work.", href: "/product" },
  { title: "Enquiries and clients", description: "Keep relationships and follow-ups together.", href: "/product/enquiries" },
  { title: "Proposals and projects", description: "Move from agreement to delivery.", href: "/product/workflow" },
  { title: "Business visibility", description: "Keep costs, records and next actions in view.", href: "/product/visibility" },
];
const solutionLinks = [
  { title: "Creative professionals", description: "A clearer way to run independent client work.", href: "/solutions/creative-professionals" },
  { title: "Creative studios", description: "Coordinate clients, delivery and operations.", href: "/solutions/creative-studios" },
  { title: "Service teams", description: "Bring project-based work into one system.", href: "/solutions/service-teams" },
  { title: "All solutions", description: "Explore who CORE is designed to support.", href: "/solutions" },
];
const primaryLinks = [
  { label: "Resources", href: "/resources" },
  { label: "Company", href: "/about" },
  { label: "Pricing", href: "/pricing" },
];

export function MarketingHeader({ activePath }: MarketingHeaderProps) {
  const [activeMenu, setActiveMenu] = useState<"product" | "solutions" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Account status unavailable");
        return (await response.json()) as { accountRegistrationEnabled?: boolean };
      })
      .then((status) => { if (active) setRegistrationEnabled(Boolean(status.accountRegistrationEnabled)); })
      .catch(() => { if (active) setRegistrationEnabled(false); });
    return () => { active = false; };
  }, []);
  const productActive = activePath === "/product" || Boolean(activePath?.startsWith("/product/"));
  const solutionsActive = activePath === "/solutions" || Boolean(activePath?.startsWith("/solutions/"));
  const closeMenus = () => { setActiveMenu(null); setMobileOpen(false); };
  const linkClass = (href: string) =>
    `rounded-full px-4 py-2.5 transition hover:bg-[var(--core-color-canvas)] hover:text-[var(--core-color-text-primary)] ${activePath === href ? "bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]" : ""}`;
  const mobileLinkClass = (href: string) =>
    `rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-[var(--core-color-canvas)] ${activePath === href ? "bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]" : ""}`;

  return (
    <header
      className="sticky top-0 z-50 border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]/95 backdrop-blur-xl"
      onMouseLeave={() => setActiveMenu(null)}
      onKeyDown={(event) => { if (event.key === "Escape") closeMenus(); }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
        <a href="/" aria-label="CORE home" className="shrink-0 transition-opacity hover:opacity-80" onClick={closeMenus}>
          <BrandLogo markSize={38} />
        </a>
        <nav className="hidden items-center gap-1 text-[13px] font-semibold text-[var(--core-color-text-secondary)] lg:flex" aria-label="Main navigation">
          {(["product", "solutions"] as const).map((menu) => (
            <button
              key={menu}
              type="button"
              aria-expanded={activeMenu === menu}
              aria-haspopup="true"
              aria-controls={`core-${menu}-menu`}
              aria-current={(menu === "product" ? productActive : solutionsActive) ? "page" : undefined}
              onMouseEnter={() => setActiveMenu(menu)}
              onFocus={() => setActiveMenu(menu)}
              onClick={() => setActiveMenu(activeMenu === menu ? null : menu)}
              className={`rounded-full px-4 py-2.5 capitalize transition hover:bg-[var(--core-color-canvas)] hover:text-[var(--core-color-text-primary)] ${activeMenu === menu || (menu === "product" ? productActive : solutionsActive) ? "bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]" : ""}`}
            >
              {menu} <span className="ml-1 text-[10px]">⌄</span>
            </button>
          ))}
          {primaryLinks.map((link) => (
            <a key={link.href} href={link.href} aria-current={activePath === link.href ? "page" : undefined} onMouseEnter={() => setActiveMenu(null)} onFocus={() => setActiveMenu(null)} className={linkClass(link.href)}>{link.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href="/account" className="hidden text-[13px] font-semibold text-[var(--core-color-text-secondary)] transition hover:text-[var(--core-color-text-primary)] sm:inline-flex">Sign in</a>
          <a href={registrationEnabled ? "/account?mode=register" : "/account"} className="core-cta-button inline-flex min-h-10 items-center rounded-full px-5 text-[13px] font-semibold">{registrationEnabled ? "Create workspace" : "Open CORE"} <span className="ml-2">↗</span></a>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-[var(--core-color-border-default)] text-lg lg:hidden" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? "×" : "☰"}</button>
        </div>
      </div>
      {(["product", "solutions"] as const).map((menu) => (
        <div
          key={menu}
          id={`core-${menu}-menu`}
          hidden={activeMenu !== menu}
          className="absolute inset-x-0 top-full border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] shadow-xl"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-10 py-8">
            {(menu === "product" ? productLinks : solutionLinks).map((item) => (
              <a key={item.title} href={item.href} onClick={closeMenus} className="rounded-2xl p-4 transition hover:bg-[var(--core-color-canvas)]">
                <span className="block text-sm font-semibold text-[var(--core-color-text-primary)]">{item.title} <span aria-hidden="true">↗</span></span>
                <span className="mt-1 block text-sm leading-6 text-[var(--core-color-text-secondary)]">{item.description}</span>
              </a>
            ))}
          </div>
        </div>
      ))}
      {mobileOpen && (
        <nav aria-label="Mobile main navigation" className="border-t border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 py-4 lg:hidden">
          <div className="mx-auto grid max-w-7xl gap-1">
            <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-muted)]">Product</p>
            {productLinks.map((item) => <a key={item.title} href={item.href} onClick={closeMenus} className={mobileLinkClass(item.href)} aria-current={activePath === item.href ? "page" : undefined}>{item.title}</a>)}
            <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-muted)]">Solutions</p>
            {solutionLinks.map((item) => <a key={item.title} href={item.href} onClick={closeMenus} className={mobileLinkClass(item.href)} aria-current={activePath === item.href ? "page" : undefined}>{item.title}</a>)}
            <div className="my-2 border-t border-[var(--core-color-border-default)]" />
            {primaryLinks.map((item) => <a key={item.href} href={item.href} onClick={closeMenus} className={mobileLinkClass(item.href)} aria-current={activePath === item.href ? "page" : undefined}>{item.label}</a>)}
            <a href="/account" onClick={closeMenus} className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Sign in</a>
          </div>
        </nav>
      )}
    </header>
  );
}
