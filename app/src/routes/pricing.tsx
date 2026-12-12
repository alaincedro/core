import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { PricingPlans, PricingComparison } from "@/components/pricing-plans";
import { MarketingFooter } from "@/components/marketing-footer";

type PublicStatus = { accountRegistrationEnabled?: boolean };

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Plans and pricing — Core" },
      { name: "description", content: "Compare all four Core packages, see proposed regional pricing and understand what is available now versus planned." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/pricing" }],
  }),
  component: Pricing,
});

function Pricing() {
  const [registrationEnabled, setRegistrationEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Account status unavailable");
        return (await response.json()) as PublicStatus;
      })
      .then((value) => { if (active) setRegistrationEnabled(Boolean(value.accountRegistrationEnabled)); })
      .catch(() => { if (active) setRegistrationEnabled(false); });
    return () => { active = false; };
  }, []);
  const accountHref = registrationEnabled ? "/account?mode=register" : "/account";

  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
          <a href="/" aria-label="Core home"><BrandLogo markSize={36} /></a>
          <nav className="hidden items-center gap-6 text-[13px] font-semibold text-[var(--core-color-text-secondary)] md:flex" aria-label="Main navigation">
            <a href="/product" className="hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" className="hover:text-[var(--core-color-text-primary)]">Solutions</a>
            <a href="/resources" className="hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/about" className="hover:text-[var(--core-color-text-primary)]">Company</a>
            <a href="/pricing" aria-current="page" className="text-[var(--core-color-accent-hover)]">Pricing</a>
          </nav>
          <details className="relative md:hidden">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--core-color-border-default)] px-3.5 text-xs font-semibold marker:hidden">Explore <span aria-hidden="true">⌄</span></summary>
            <nav aria-label="Mobile main navigation" className="absolute right-0 top-full z-50 mt-2 grid w-64 gap-1 rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-3 shadow-xl">
              <a href="/product" className="rounded-xl px-3 py-2.5 text-sm hover:bg-[var(--core-color-surface-muted)]">Product</a>
              <a href="/solutions" className="rounded-xl px-3 py-2.5 text-sm hover:bg-[var(--core-color-surface-muted)]">Solutions</a>
              <a href="/resources" className="rounded-xl px-3 py-2.5 text-sm hover:bg-[var(--core-color-surface-muted)]">Resources</a>
              <a href="/about" className="rounded-xl px-3 py-2.5 text-sm hover:bg-[var(--core-color-surface-muted)]">Company</a>
              <a href="/pricing" className="rounded-xl px-3 py-2.5 text-sm hover:bg-[var(--core-color-surface-muted)]">Pricing</a>
              <a href="/account" className="rounded-xl px-3 py-2.5 text-sm hover:bg-[var(--core-color-surface-muted)]">Sign in</a>
            </nav>
          </details>
          <a href={accountHref} className="core-cta-button inline-flex min-h-10 items-center rounded-full px-5 text-[13px] font-semibold">{registrationEnabled ? "Create workspace" : "Sign in"} <span className="ml-2">↗</span></a>
        </div>
      </header>

      <section className="bg-[var(--core-color-surface)] px-5 pb-12 pt-16 sm:px-8 lg:px-10 lg:pb-16 lg:pt-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Plans and pricing</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl">The right tools for every stage of work.</h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)]">Start with the essentials. Compare the proposed packages, choose your pricing region and see which parts of Core are available today.</p>
        </div>
      </section>

      <PricingPlans accountHref={accountHref} registrationEnabled={registrationEnabled} sectionId="all-plans" />
      <PricingComparison />

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Pricing, without surprises</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-.04em]">Clear terms before checkout.</h2>
          </div>
          <div className="divide-y divide-[var(--core-color-border-default)] border-y border-[var(--core-color-border-default)]">
            {[
              ["Are these prices final?", "No. Pro, Enterprise and Business amounts are proposed planning figures. They are not live checkout prices, commitments or purchase offers."],
              ["Can I buy a paid package today?", "No. Only the Free workspace is currently available. Paid packages remain closed until capabilities, limits, billing and release requirements are approved and implemented."],
              ["Why show proposed prices?", "To make the intended package structure transparent and support customer discovery. Proposed amounts may change after validation."],
              ["Can I pay quarterly?", "No. The current subscription flow is designed for monthly and annual billing only."],
              ["Does Core process payments from my customers?", "No. Core records payment information for business visibility; it is not a payment processor for your customers."],
            ].map(([question, answer]) => (
              <details key={question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-sm font-semibold marker:hidden">{question}<span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--core-color-surface-muted)] text-base font-normal transition group-open:rotate-45">+</span></summary>
                <p className="max-w-3xl pt-4 pr-10 text-sm leading-7 text-[var(--core-color-text-secondary)]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <MarketingFooter />
    </main>
  );
}
