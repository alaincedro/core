import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type PublicBillingStatus = {
  accountRegistrationEnabled?: boolean;
  monthlyPlanEnabled?: boolean;
  yearlyPlanEnabled?: boolean;
  proMonthlyPrice?: string | null;
  proYearlyPrice?: string | null;
};

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Plans and pricing — Core" },
      { name: "description", content: "Start with Core Free. See the Pro release status and future organization packages." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/pricing" }],
  }),
  component: Pricing,
});

function Pricing() {
  const [billing, setBilling] = useState<PublicBillingStatus>({});
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Pricing status unavailable");
        return (await response.json()) as PublicBillingStatus;
      })
      .then((value) => { if (active) setBilling(value); })
      .catch(() => { if (active) setBilling({}); });
    return () => { active = false; };
  }, []);

  const registrationEnabled = Boolean(billing.accountRegistrationEnabled);
  const monthlyEnabled = Boolean(billing.monthlyPlanEnabled);
  const yearlyEnabled = Boolean(billing.yearlyPlanEnabled);
  const paidCheckoutEnabled = monthlyEnabled || yearlyEnabled;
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
            <a href="/pricing" aria-current="page" className="text-[var(--core-color-accent-hover)]">Pricing</a>
          </nav>
          <details className="relative md:hidden">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--core-color-border-default)] px-3.5 text-xs font-semibold text-[var(--core-color-text-primary)] marker:hidden">Explore <span aria-hidden="true">⌄</span></summary>
            <nav aria-label="Mobile main navigation" className="absolute right-0 top-full z-50 mt-2 grid w-64 gap-1 rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-3 shadow-xl">
              <a href="/product" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Product</a>
              <a href="/solutions" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Solutions</a>
              <a href="/resources" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Resources</a>
              <a href="/pricing" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Pricing</a>
              <a href="/account" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Sign in</a>
            </nav>
          </details>
          <div className="flex items-center gap-3">
            <a href="/account" className="hidden text-[13px] font-semibold text-[var(--core-color-text-secondary)] hover:text-[var(--core-color-text-primary)] sm:inline-flex">Sign in</a>
            <a href={accountHref} className="core-cta-button inline-flex min-h-10 items-center rounded-full px-5 text-[13px] font-bold">{registrationEnabled ? "Create workspace" : "Sign in"} <span className="ml-2">↗</span></a>
          </div>
        </div>
      </header>

      <section className="bg-[var(--core-color-surface)] px-5 pb-16 pt-16 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Plans and pricing</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-.06em] sm:text-6xl">Start with what you need. Pay only when the value is clear.</h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)] sm:text-lg">Core starts with a useful Free workspace. Pro will be offered when its paid capabilities, limits and checkout are ready—and its price will be clear before anyone subscribes.</p>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-5 lg:grid-cols-2">
            <article className="flex flex-col rounded-[1.75rem] border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-7 sm:p-10">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--core-color-text-secondary)]">Free</p>
                <span className="rounded-full bg-[var(--core-color-accent-subtle)] px-3 py-1.5 text-[10px] font-bold text-[var(--core-color-accent-hover)]">Available</span>
              </div>
              <h2 className="mt-6 text-3xl font-semibold tracking-[-.045em]">A place to run the essentials.</h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-[var(--core-color-text-secondary)]">Start organizing the client work you already do, without a subscription fee.</p>
              <p className="mt-8 text-5xl font-semibold tracking-[-.06em]">Free</p>
              <p className="mt-2 text-xs text-[var(--core-color-text-secondary)]">No subscription fee</p>
              <ul className="mt-8 flex-1 space-y-3 text-sm leading-6">
                {["Client and opportunity records", "Proposals and itemized quotations", "Projects, tasks and milestones", "Pricing, time and project-cost tools", "Local export and restore"].map((item) => <li key={item} className="flex gap-3"><span className="text-[var(--core-color-accent-hover)]">✓</span>{item}</li>)}
              </ul>
              <a href={accountHref} className="core-cta-button mt-10 inline-flex min-h-12 items-center justify-center rounded-full px-6 text-sm font-bold">{registrationEnabled ? "Start for free" : "Sign in to Core"} <span className="ml-2">↗</span></a>
            </article>

            <article className="relative flex flex-col rounded-[1.75rem] border border-[var(--core-color-accent-hover)] bg-[var(--core-color-surface)] p-7 shadow-[0_20px_70px_rgba(10,35,28,.07)] sm:p-10">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Pro</p>
                <span className="rounded-full bg-[var(--core-color-surface-muted)] px-3 py-1.5 text-[10px] font-bold text-[var(--core-color-text-secondary)]">{paidCheckoutEnabled ? "Checkout enabled" : "In preparation"}</span>
              </div>
              <h2 className="mt-6 text-3xl font-semibold tracking-[-.045em]">More room for your client work.</h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-[var(--core-color-text-secondary)]">Pro is being prepared for independent professionals who need more from their daily operating system. Its included capabilities and limits will be published before sale.</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[var(--core-color-canvas)] p-5">
                  <p className="text-xs font-semibold text-[var(--core-color-text-secondary)]">Monthly</p>
                  <p className="mt-3 text-2xl font-semibold tracking-tight">{monthlyEnabled ? billing.proMonthlyPrice || "Price at checkout" : "Not available yet"}</p>
                  <p className="mt-2 text-xs text-[var(--core-color-text-secondary)]">{monthlyEnabled ? "Billed monthly" : "Awaiting release approval"}</p>
                </div>
                <div className="rounded-2xl bg-[var(--core-color-canvas)] p-5">
                  <p className="text-xs font-semibold text-[var(--core-color-text-secondary)]">Annual</p>
                  <p className="mt-3 text-2xl font-semibold tracking-tight">{yearlyEnabled ? billing.proYearlyPrice || "Price at checkout" : "Not available yet"}</p>
                  <p className="mt-2 text-xs text-[var(--core-color-text-secondary)]">{yearlyEnabled ? "Billed annually, upfront" : "Awaiting release approval"}</p>
                </div>
              </div>
              <ul className="mt-7 flex-1 space-y-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">
                <li>Final features and usage limits published before checkout</li>
                <li>Monthly and annual options only when enabled</li>
                <li>Subscription access changes only after verified provider confirmation</li>
              </ul>
              <a href="/account" className="mt-10 inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--core-color-border-strong)] px-6 text-sm font-bold transition hover:bg-[var(--core-color-canvas)]">{paidCheckoutEnabled ? "Sign in to view Pro options" : "Explore account options"} <span className="ml-2">↗</span></a>
              <p className="mt-3 text-xs leading-5 text-[var(--core-color-text-secondary)]">{paidCheckoutEnabled ? "Only the enabled billing intervals can be selected." : "No payment will be requested while paid checkout is disabled."}</p>
            </article>
          </div>
        </div>
      </section>

      <section className="bg-[var(--core-color-surface)] px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">For growing organizations</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">A wider operating model, when it is ready.</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--core-color-text-secondary)]">Enterprise and Business are future package concepts. They are not subscriptions available to purchase today.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-[var(--core-color-border-default)] p-7">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-secondary)]">Future package</p>
              <h3 className="mt-3 text-2xl font-semibold">Enterprise</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--core-color-text-secondary)]">For growing teams that need more coordinated workspaces, administration and role-aware operating controls.</p>
              <p className="mt-5 text-xs font-semibold text-[var(--core-color-text-secondary)]">Scope and pricing not yet published.</p>
            </article>
            <article className="rounded-2xl border border-[var(--core-color-border-default)] p-7">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-secondary)]">Future package</p>
              <h3 className="mt-3 text-2xl font-semibold">Business</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--core-color-text-secondary)]">For established organizations with broader operational, reporting, integration and onboarding requirements.</p>
              <p className="mt-5 text-xs font-semibold text-[var(--core-color-text-secondary)]">Scope and pricing not yet published.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Pricing, without surprises</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.05em]">Clear terms before checkout.</h2>
          </div>
          <div className="divide-y divide-[var(--core-color-border-default)] border-y border-[var(--core-color-border-default)]">
            {[
              ["Are the Pro prices final?", "No proposed price is displayed as a live price. Public amounts come from verified billing configuration and appear only when the corresponding checkout interval is enabled."],
              ["Can I pay quarterly?", "No. The current subscription flow supports monthly and annual billing only."],
              ["Does Core process payments from my customers?", "No. Core records payment information for business visibility; it is not a payment processor for your customers."],
              ["Are Enterprise and Business available?", "No. They are future package concepts. Their features, limits and pricing will be published only when the capabilities and operating commitments are ready."],
              ["When does a paid plan become active?", "Only after the payment provider confirms the subscription through a verified webhook. Returning from checkout alone does not activate paid access."],
            ].map(([question, answer]) => (
              <details key={question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-sm font-semibold marker:hidden">{question}<span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--core-color-surface-muted)] text-base font-normal text-[var(--core-color-accent-hover)] transition group-open:rotate-45">+</span></summary>
                <p className="max-w-3xl pt-4 pr-10 text-sm leading-7 text-[var(--core-color-text-secondary)]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[var(--core-color-surface)] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 border-t border-[var(--core-color-border-default)] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><BrandLogo markSize={30} /><span className="text-xs font-semibold">Everything runs from the Core.</span></div>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-[var(--core-color-text-secondary)]" aria-label="Footer navigation">
            <a href="/product" className="hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" className="hover:text-[var(--core-color-text-primary)]">Solutions</a>
            <a href="/resources" className="hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/account" className="hover:text-[var(--core-color-text-primary)]">Sign in</a>
          </nav>
          <p className="text-[10px] text-[var(--core-color-text-secondary)]">© {new Date().getFullYear()} Core</p>
        </div>
      </footer>
    </main>
  );
}
