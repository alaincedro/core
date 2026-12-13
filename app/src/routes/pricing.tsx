import { createFileRoute } from "@tanstack/react-router";
import { usePublicSystemStatus } from "@/hooks/use-public-system-status";
import { PricingPlans, PricingComparison } from "@/components/pricing-plans";
import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";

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
  const { registrationEnabled, accountHref, status } = usePublicSystemStatus();

  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <MarketingHeader activePath="/pricing" />

      <section className="bg-[var(--core-color-surface)] px-5 pb-12 pt-16 sm:px-8 lg:px-10 lg:pb-16 lg:pt-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Plans and pricing</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl">The right tools for every stage of work.</h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)]">Start with the essentials. Compare the proposed packages, choose your pricing region and see which parts of Core are available today.</p>
        </div>
      </section>

      <PricingPlans accountHref={accountHref} registrationEnabled={registrationEnabled} sectionId="all-plans" monthlyPlanEnabled={Boolean(status.monthlyPlanEnabled)} yearlyPlanEnabled={Boolean(status.yearlyPlanEnabled)} proMonthlyPrice={status.proMonthlyPrice} proYearlyPrice={status.proYearlyPrice} />
      <PricingComparison />

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Pricing, without surprises</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-.04em]">Clear terms before checkout.</h2>
          </div>
          <div className="divide-y divide-[var(--core-color-border-default)] border-y border-[var(--core-color-border-default)]">
            {[
              ["Are these prices final?", "The Pro price is taken from the live Paddle catalog when checkout is enabled. Enterprise and Business remain future packages and their displayed figures are planning estimates, not purchase offers."],
              ["Can I buy Pro today?", "Pro's capacity rules and billing flow are implemented. Each billing interval becomes purchasable as soon as its approved live Paddle gateway configuration is connected and confirmed by CORE. Enterprise and Business remain future packages."],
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
