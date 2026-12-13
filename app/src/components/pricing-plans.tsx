import { useState } from "react";

type PricingPlansProps = {
  accountHref: string;
  registrationEnabled: boolean;
  sectionId?: string;
  compact?: boolean;
  monthlyPlanEnabled?: boolean;
  yearlyPlanEnabled?: boolean;
  proMonthlyPrice?: string | null;
  proYearlyPrice?: string | null;
};

type Region = "global" | "rwanda";
type Interval = "monthly" | "annual";

const plans = [
  {
    name: "Free",
    audience: "For getting started",
    description: "The essential workspace to organize client work and keep projects moving.",
    global: { monthly: 0, annual: 0 },
    rwanda: { monthly: 0, annual: 0 },
    status: "Available now",
    available: true,
    features: ["Up to 25 clients and 50 leads", "Up to 5 active projects and 100 tasks", "Up to 25 proposals", "Core daily workflow and workspace sync", "Local export and restore"],
    kind: "free",
  },
  {
    name: "Pro",
    audience: "For independent professionals",
    description: "Everything in Free, with substantially more room to manage a growing business without running into starter-plan capacity limits.",
    global: { monthly: 0, annual: 0 },
    rwanda: { monthly: 0, annual: 0 },
    status: "Ready · payment gateway connection pending",
    available: false,
    features: ["Everything in Free", "Up to 500 clients and 2,000 leads", "Up to 500 active projects and 2,000 tasks", "Up to 2,000 proposals and scope changes", "Up to 500 expenses and 10,000 time and payment records", "Up to 500 products"],
    kind: "pro",
  },
  {
    name: "Enterprise",
    audience: "For growing teams",
    description: "A coordinated workspace for teams that need shared visibility and stronger administration.",
    global: { monthly: 39, annual: 390 },
    rwanda: { monthly: 35000, annual: 350000 },
    status: "Future package · proposed",
    available: false,
    features: ["Proposed team workspaces", "Role-aware administration", "Shared operational reporting", "Centralized team visibility"],
    kind: "enterprise",
  },
  {
    name: "Business",
    audience: "For established organizations",
    description: "A broader operating model for organizations with more complex processes and integration needs.",
    global: { monthly: 99, annual: 990 },
    rwanda: { monthly: 90000, annual: 900000 },
    status: "Future package · proposed",
    available: false,
    features: ["Broader organization controls", "Advanced reporting and integrations", "Structured onboarding model", "Expanded operating support"],
    kind: "business",
  },
] as const;

function PlanGlyph({ kind }: { kind: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" {...common}>
      {kind === "free" && <><circle cx="12" cy="8" r="3.2" /><path d="M5 20c.5-3.3 2.8-5 7-5s6.5 1.7 7 5" /></>}
      {kind === "pro" && <><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>}
      {kind === "enterprise" && <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h2m2 0h2M9 11h2m2 0h2M9 15h2m2 0h2M10 21v-3h4v3" /></>}
      {kind === "business" && <><path d="M3 21h18M5 21V8l7-4 7 4v13M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10 21v-4h4v4" /></>}
    </svg>
  );
}

function formatMonthlyEquivalent(value: number, region: Region) {
  return region === "rwanda"
    ? `RWF ${Math.round(value).toLocaleString("en-US")}`
    : "$" + value.toFixed(2);
}

function formatPrice(value: number, region: Region) {
  if (value === 0) return "Free";
  return region === "rwanda" ? `RWF ${value.toLocaleString("en-US")}` : `$${value.toLocaleString("en-US")}`;
}

export function PricingPlans({ accountHref, registrationEnabled, sectionId = "pricing", compact = false, monthlyPlanEnabled = false, yearlyPlanEnabled = false, proMonthlyPrice, proYearlyPrice }: PricingPlansProps) {
  const [region, setRegion] = useState<Region>("rwanda");
  const [interval, setInterval] = useState<Interval>("monthly");

  return (
    <section id={sectionId} className={`scroll-mt-24 bg-[var(--core-color-canvas)] px-5 ${compact ? "py-14 sm:px-8 lg:px-10 lg:py-16" : "py-16 sm:px-8 lg:px-10 lg:py-24"}`}>
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Simple, transparent plans</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">A plan for the way you work.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--core-color-text-secondary)]">Start with the essentials. Choose more capability as your work and organization grow.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-1" aria-label="Pricing region">
              <button type="button" aria-pressed={region === "rwanda"} onClick={() => setRegion("rwanda")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${region === "rwanda" ? "bg-[var(--core-color-text-primary)] text-white" : "text-[var(--core-color-text-secondary)]"}`}>Rwanda</button>
              <button type="button" aria-pressed={region === "global"} onClick={() => setRegion("global")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${region === "global" ? "bg-[var(--core-color-text-primary)] text-white" : "text-[var(--core-color-text-secondary)]"}`}>International</button>
            </div>
            <div className="inline-flex rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-1" aria-label="Billing interval">
              <button type="button" aria-pressed={interval === "monthly"} onClick={() => setInterval("monthly")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${interval === "monthly" ? "bg-[var(--core-color-text-primary)] text-white" : "text-[var(--core-color-text-secondary)]"}`}>Monthly</button>
              <button type="button" aria-pressed={interval === "annual"} onClick={() => setInterval("annual")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${interval === "annual" ? "bg-[var(--core-color-text-primary)] text-white" : "text-[var(--core-color-text-secondary)]"}`}>Annual</button>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const amount = plan[region][interval];
            const annualEquivalent = interval === "annual" && amount > 0 ? amount / 12 : null;
            const isFeatured = plan.kind === "pro";
            const proIntervalEnabled = interval === "monthly" ? monthlyPlanEnabled : yearlyPlanEnabled;
            const isAvailable = plan.kind === "free" ? true : plan.kind === "pro" ? proIntervalEnabled : false;
            const configuredProPrice = interval === "monthly" ? proMonthlyPrice : proYearlyPrice;
            return (
              <article key={plan.name} className={`flex min-w-0 flex-col rounded-2xl border bg-[var(--core-color-surface)] p-6 sm:p-7 ${isFeatured ? "border-[var(--core-color-accent)] shadow-[0_8px_28px_rgba(9,10,12,.06)]" : "border-[var(--core-color-border-default)]"}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--core-color-surface-muted)] text-[var(--core-color-text-primary)]"><PlanGlyph kind={plan.kind} /></span>
                  {isFeatured && <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-[var(--core-color-accent-hover)]">Recommended upgrade</span>}
                </div>
                <h3 className="mt-6 text-xl font-semibold tracking-[-.03em]">{plan.name}</h3>
                <p className="mt-1 text-xs font-medium text-[var(--core-color-text-secondary)]">{plan.audience}</p>
                <p className="mt-4 min-h-[4.5rem] text-sm leading-6 text-[var(--core-color-text-secondary)]">{plan.description}</p>
                <div className="mt-6 border-t border-[var(--core-color-border-default)] pt-5">
                  <p className="text-3xl font-semibold tracking-[-.05em]">{plan.kind === "pro" ? configuredProPrice || (proIntervalEnabled ? "Price at checkout" : "Gateway pending") : plan.kind === "business" && amount > 0 ? "From " + formatPrice(amount, region) : formatPrice(amount, region)}</p>
                  {plan.kind === "pro" && <p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{proIntervalEnabled ? interval === "monthly" ? "per month · month-to-month" : "per year · billed upfront" : "Live price will appear when the payment gateway is connected."}</p>}
                  {plan.kind !== "pro" && amount > 0 && <p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{interval === "monthly" ? "per month · month-to-month" : `per year · billed upfront · ${plan.kind === "business" ? "from " : ""}${formatMonthlyEquivalent(annualEquivalent!, region)}/mo equivalent`}</p>}
                  {plan.kind !== "pro" && amount === 0 && <p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">No subscription fee</p>}
                </div>
                <p className={`mt-5 text-[11px] font-semibold ${isAvailable ? "text-[var(--core-color-text-secondary)]" : "text-[var(--core-color-accent-hover)]"}`}>{plan.kind === "pro" && proIntervalEnabled ? "Available now" : plan.status}</p>
                <ul className="mt-5 flex-1 space-y-3 text-sm leading-5 text-[var(--core-color-text-secondary)]">
                  {plan.features.map((feature) => <li key={feature} className="flex gap-2.5"><svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--core-color-accent-hover)]" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m4 10 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{feature}</span></li>)}
                </ul>
                {isAvailable ? (
                  <a href={accountHref} className="core-cta-button mt-7 inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold">{plan.kind === "pro" ? "Start Pro" : registrationEnabled ? "Start for free" : "Sign in"} <span className="ml-2">↗</span></a>
                ) : (
                  <span className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--core-color-border-default)] px-4 text-center text-xs font-semibold text-[var(--core-color-text-secondary)]">{plan.kind === "pro" ? "Payment gateway connection pending" : "Coming later"}</span>
                )}
              </article>
            );
          })}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="max-w-3xl text-xs leading-6 text-[var(--core-color-text-secondary)]">Pro capacity is defined and enforced by CORE. Pro checkout and live pricing activate automatically when the payment gateway's approved live configuration is connected. Enterprise and Business remain future packages.</p><a href="/pricing#comparison" className="shrink-0 text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">Compare package scope ↗</a></div>
      </div>
    </section>
  );
}

export function PricingComparison() {
  const rows = [
    ["Client and opportunity records", "Available", "Included in proposal", "Planned", "Planned"],
    ["Quotes and proposals", "Available", "Included in proposal", "Planned", "Planned"],
    ["Projects, tasks and milestones", "Available", "Included in proposal", "Planned", "Planned"],
    ["Workspace capacity", "Starter limits", "Expanded limits", "Planned", "Planned"],
    ["Time, pricing and project costs", "Available", "Included", "Planned", "Planned"],
    ["Local export and restore", "Available", "Included", "Planned", "Planned"],
    ["Advanced reporting and assisted workflows", "Not included", "Not included yet", "Planned", "Planned"],
    ["Team workspaces and administration", "Not defined", "Not defined", "Planned", "Planned"],
    ["Advanced integrations and onboarding", "Not included", "Not defined", "Not defined", "Planned"],
  ];
  return (
    <section id="comparison" className="bg-[var(--core-color-surface)] px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Plan comparison</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-.04em] sm:text-4xl">See what each package is designed to include.</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--core-color-text-secondary)]">This is an indicative roadmap, not a contractual feature or usage-limit matrix. Planned capabilities are not represented as available product functionality.</p>
        </div>
        <div className="mt-9 overflow-x-auto rounded-2xl border border-[var(--core-color-border-default)]">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="bg-[var(--core-color-surface-muted)]">
              <tr>
                {["Capability", "Free", "Pro", "Enterprise", "Business"].map((heading) => <th key={heading} scope="col" className="px-5 py-4 text-xs font-semibold text-[var(--core-color-text-primary)]">{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => <tr key={row[0]} className="border-t border-[var(--core-color-border-default)]">
                {row.map((cell, index) => <td key={cell + index} className={`px-5 py-4 ${index === 0 ? "font-medium text-[var(--core-color-text-primary)]" : "text-[var(--core-color-text-secondary)]"}`}>{cell}</td>)}
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
