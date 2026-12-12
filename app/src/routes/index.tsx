import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { PricingPlans } from "@/components/pricing-plans";
import { MarketingFooter } from "@/components/marketing-footer";

type PublicBillingStatus = { accountRegistrationEnabled?: boolean };

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "canonical", href: "https://core.crt.rw/" }],
    meta: [
      { title: "CORE — A clearer way to run your business" },
      { name: "description", content: "Bring client relationships, proposals, projects, delivery and business visibility into one connected workspace." },
      { property: "og:title", content: "CORE — A clearer way to run your business" },
      { property: "og:description", content: "From the first conversation to the final payment, keep the work connected." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Index,
});

const capabilities = [
  ["01", "Bring every client into view", "Keep enquiries, people, conversations and next steps together."],
  ["02", "Make the agreement clear", "Create proposals and quotations with clear scope, deliverables and pricing."],
  ["03", "Keep delivery moving", "Organize projects, tasks, milestones, time and approved changes."],
  ["04", "Understand the whole picture", "Keep project value, costs, expenses and recorded payments close to the work."],
];

function Index() {
  const [billing, setBilling] = useState<PublicBillingStatus>({});
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Status unavailable");
        return (await response.json()) as PublicBillingStatus;
      })
      .then((value) => { if (active) setBilling(value); })
      .catch(() => { if (active) setBilling({}); });
    return () => { active = false; };
  }, []);
  const registrationEnabled = Boolean(billing.accountRegistrationEnabled);
  const accountHref = registrationEnabled ? "/account?mode=register" : "/account";
  return (
    <main className="min-h-dvh overflow-hidden bg-[var(--core-color-surface)] text-[var(--core-color-text-primary)]">
      <header className="sticky top-0 z-40 border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8 lg:px-10">
          <a href="/" aria-label="CORE home" className="shrink-0"><BrandLogo markSize={36} /></a>
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[var(--core-color-text-secondary)] md:flex" aria-label="Main navigation">
            <a href="/product" className="transition hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" className="transition hover:text-[var(--core-color-text-primary)]">Solutions</a>
            <a href="/resources" className="transition hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/about" className="transition hover:text-[var(--core-color-text-primary)]">Company</a>
            <a href="/pricing" className="transition hover:text-[var(--core-color-text-primary)]">Pricing</a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="/account" className="hidden px-2 py-2 text-[13px] font-medium text-[var(--core-color-text-secondary)] hover:text-[var(--core-color-text-primary)] sm:inline-flex">Sign in</a>
            <a href={accountHref} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--core-obsidian-void)] px-5 text-[13px] font-semibold text-white transition hover:bg-[var(--core-emerald-hover)]">
              {registrationEnabled ? "Get started" : "Open CORE"} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </header>

      <section className="px-5 pb-16 pt-20 text-center sm:px-8 sm:pb-20 sm:pt-28 lg:pt-32">
        <div className="mx-auto max-w-5xl">
          <p className="mb-7 text-[11px] font-semibold uppercase tracking-[.2em] text-[var(--core-color-text-secondary)]">The workspace for client work</p>
          <h1 className="mx-auto max-w-4xl text-5xl font-semibold leading-[1.04] tracking-[-.065em] sm:text-6xl lg:text-[5.25rem]">
            Make room for the work that matters.
          </h1>
          <p className="mx-auto mt-8 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)] sm:text-lg">
            CORE brings clients, proposals, projects and business operations together, so you can spend less time managing the moving parts and more time moving work forward.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a href={accountHref} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--core-obsidian-void)] px-7 text-sm font-semibold text-white transition hover:bg-[var(--core-emerald-hover)]">{registrationEnabled ? "Create your workspace" : "Explore CORE"} <span aria-hidden="true">↗</span></a>
            <a href="/product" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[var(--core-color-border-default)] px-7 text-sm font-semibold transition hover:border-[var(--core-color-border-strong)] hover:bg-[var(--core-color-canvas)]">See how it works <span aria-hidden="true">→</span></a>
          </div>
        </div>

        <div className="mx-auto mt-16 max-w-6xl text-left sm:mt-20">
          <div className="overflow-hidden rounded-[1.4rem] border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] p-2 shadow-[0_28px_90px_rgba(9,10,12,.10)] sm:rounded-[1.8rem] sm:p-3">
            <div className="overflow-hidden rounded-[1rem] border border-[var(--core-color-border-default)] bg-white sm:rounded-[1.3rem]">
              <div className="flex items-center justify-between border-b border-[var(--core-color-border-default)] px-5 py-4 sm:px-7">
                <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--core-obsidian-void)] text-xs font-bold text-white">C</span><span className="text-sm font-semibold tracking-tight">My workspace</span></div>
                <span className="rounded-full border border-[var(--core-color-border-default)] px-3 py-1.5 text-[10px] font-medium text-[var(--core-color-text-secondary)]">Workspace overview</span>
              </div>
              <div className="grid md:grid-cols-[190px_1fr]">
                <aside className="hidden border-r border-[var(--core-color-border-default)] p-5 md:block">
                  <p className="mb-4 text-[9px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-muted)]">Workspace</p>
                  {["My Day", "Enquiries", "Clients", "Proposals", "Projects", "Finances"].map((item, i) => <div key={item} className={`mb-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs ${i === 0 ? "bg-[var(--core-color-canvas)] font-semibold text-[var(--core-color-text-primary)]" : "text-[var(--core-color-text-secondary)]"}`}><span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />{item}</div>)}
                </aside>
                <div className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div><p className="text-[10px] font-medium text-[var(--core-color-text-muted)]">MONDAY · WORKSPACE OVERVIEW</p><h2 className="mt-2 text-2xl font-semibold tracking-[-.04em]">Your work, in one view.</h2></div>
                    <span className="text-xs text-[var(--core-color-text-secondary)]">A clearer place to start</span>
                  </div>
                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    {[["Open projects", "08", "Keep delivery on track"], ["Follow-ups", "12", "Know who needs you"], ["Outstanding", "04", "Keep balances visible"]].map(([label, value, note]) => <div key={label} className="rounded-xl border border-[var(--core-color-border-default)] p-4"><p className="text-xs text-[var(--core-color-text-secondary)]">{label}</p><p className="mt-3 text-3xl font-semibold tracking-[-.05em]">{value}</p><p className="mt-1 text-[10px] text-[var(--core-color-text-muted)]">{note}</p></div>)}
                  </div>
                  <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
                    <div className="rounded-xl border border-[var(--core-color-border-default)] p-4">
                      <div className="flex items-center justify-between"><h3 className="text-xs font-semibold">What needs attention</h3><span className="text-[10px] text-[var(--core-color-text-muted)]">My Day</span></div>
                      {["Follow up on the studio enquiry", "Review the project proposal", "Confirm the next delivery milestone"].map((item, i) => <div key={item} className="flex items-center gap-3 border-t border-[var(--core-color-border-default)] py-3 first:mt-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--core-color-canvas)] text-[10px] font-semibold">{i + 1}</span><span className="text-xs text-[var(--core-color-text-secondary)]">{item}</span><span className="ml-auto text-[10px] text-[var(--core-color-text-muted)]">Today</span></div>)}
                    </div>
                    <div className="rounded-xl border border-[var(--core-color-border-default)] p-4"><h3 className="text-xs font-semibold">A connected workflow</h3><div className="mt-4 space-y-3">{["Enquiry", "Agreement", "Project", "Payment record"].map((item, i) => <div key={item} className="flex items-center gap-3"><span className="grid h-7 w-7 place-items-center rounded-full border border-[var(--core-color-border-default)] text-[10px] font-semibold">{i + 1}</span><span className="text-xs text-[var(--core-color-text-secondary)]">{item}</span>{i < 3 && <span className="ml-auto text-[10px] text-[var(--core-color-text-muted)]">↓</span>}</div>)}</div></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-[10px] text-[var(--core-color-text-muted)]">A preview of the connected workspace experience.</p>
        </div>
      </section>

      <section className="border-y border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-text-muted)]">From first contact to finished work</p>
          <p className="max-w-2xl text-sm leading-7 text-[var(--core-color-text-secondary)]">One connected journey for the relationships, agreements, delivery and records behind your business.</p>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl"><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[var(--core-color-text-muted)]">A connected way to work</p><h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-.055em] sm:text-5xl">Less switching between tools. More progress in the work.</h2><p className="mt-6 text-base leading-8 text-[var(--core-color-text-secondary)]">Good client work rarely happens in one step. CORE keeps the context connected as an enquiry becomes an agreement, an agreement becomes a project, and a project becomes completed work.</p></div>
          <div className="mt-14 grid gap-x-10 gap-y-12 border-t border-[var(--core-color-border-default)] pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map(([number, title, description]) => <article key={number}><span className="text-[11px] font-semibold tabular-nums text-[var(--core-color-text-muted)]">{number}</span><h3 className="mt-5 text-lg font-semibold tracking-[-.03em]">{title}</h3><p className="mt-3 text-sm leading-7 text-[var(--core-color-text-secondary)]">{description}</p></article>)}
          </div>
          <div className="mt-12"><a href="/product" className="inline-flex items-center gap-2 text-sm font-semibold underline decoration-[var(--core-color-border-strong)] underline-offset-4 hover:text-[var(--core-color-accent-hover)]">Explore the product <span aria-hidden="true">↗</span></a></div>
        </div>
      </section>

      <section className="bg-[var(--core-color-canvas)] px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[var(--core-color-text-muted)]">Made for client work</p><h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-.055em] sm:text-5xl">Built around the way independent teams actually work.</h2></div>
          <div className="grid gap-7 sm:grid-cols-2">
            {[
              ["Creative professionals", "Photographers, videographers and designers managing enquiries, quotes, projects and delivery."],
              ["Independent studios", "Small teams coordinating client relationships, shared responsibilities and project finances."],
              ["Service businesses", "People who sell expertise, agree on a scope and deliver work for clients."],
              ["Growing teams", "Businesses ready to replace disconnected records with a more consistent operating rhythm."],
            ].map(([title, description]) => <article key={title} className="border-t border-[var(--core-color-border-default)] pt-5"><h3 className="text-base font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-[var(--core-color-text-secondary)]">{description}</p></article>)}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[var(--core-color-text-muted)]">Plans that grow with your work</p><h2 className="mt-5 text-4xl font-semibold tracking-[-.055em] sm:text-5xl">Start with what you need. See every plan.</h2><p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)]">Compare CORE packages in one place. Proposed paid plans are clearly identified while availability and checkout are being finalized.</p></div></div>
        <div className="mx-auto mt-10 max-w-7xl"><PricingPlans accountHref={accountHref} registrationEnabled={registrationEnabled} sectionId="pricing" compact /></div>
      </section>

      <section className="border-y border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-5 py-16 text-center sm:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl"><h2 className="text-4xl font-semibold leading-[1.08] tracking-[-.055em] sm:text-5xl">Give the work a better place to happen.</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[var(--core-color-text-secondary)]">Bring the moving parts together and make the next step clearer.</p><a href={accountHref} className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--core-obsidian-void)] px-7 text-sm font-semibold text-white transition hover:bg-[var(--core-emerald-hover)]">{registrationEnabled ? "Create your workspace" : "Sign in to CORE"} <span aria-hidden="true">↗</span></a></div>
      </section>
      <MarketingFooter />
    </main>
  );
}
