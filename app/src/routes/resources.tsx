import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/resources")({
  head: () => ({
    meta: [
      { title: "Resources — Core" },
      { name: "description", content: "Practical guidance for pricing client work, writing clear proposals and managing project cash flow." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/resources" }],
  }),
  component: Resources,
});

const guides = [
  {
    id: "pricing",
    number: "01",
    category: "PRICING",
    title: "Price the work, not just the hours.",
    intro: "A reliable quote starts with the real effort, cost and risk behind the work—not with copying another person's rate.",
    steps: [
      ["Understand your monthly floor", "Add the income you need to earn to your recurring business costs. Include software, equipment, internet, workspace and other overhead."],
      ["Estimate realistic billable time", "Leave room for sales, administration, communication, revisions, learning and time away from work."],
      ["Break the project into stages", "Estimate briefing, research, preparation, production, client communication, revisions and final delivery separately."],
      ["Price uncertainty deliberately", "Rush deadlines, unclear briefs and external dependencies create risk. State assumptions and account for them before sending the quote."],
      ["Set clear boundaries", "List deliverables, exclusions, revision rounds, client responsibilities and how additional work is approved."],
    ],
    note: "A calculator can help with the arithmetic. It cannot tell you what a buyer will pay. Validate your offer with real conversations and buying behaviour.",
  },
  {
    id: "proposals",
    number: "02",
    category: "PROPOSALS",
    title: "Make the decision easy to understand.",
    intro: "A proposal should help a client understand the outcome, the work involved, the timeline and the investment.",
    steps: [
      ["Start with the client's goal", "Restate the result the client wants in plain language. Show that you understood the brief."],
      ["Explain your approach", "Describe the main stages of work and why they matter. Keep technical detail proportional to the project."],
      ["Name every deliverable", "Specify each final item, its format where relevant and how it will be handed over."],
      ["Make the boundaries visible", "State exclusions, dependencies, revision rounds and how scope changes are reviewed and approved."],
      ["Show the timeline and investment", "Set out stages, decision points, total fee, payment milestones and the conditions that start the work."],
    ],
    note: "A proposal is not a substitute for a formal agreement where one is appropriate. Use written terms that fit the project and the laws that apply.",
  },
  {
    id: "cashflow",
    number: "03",
    category: "CASH FLOW",
    title: "Keep project money visible.",
    intro: "A proposal is not cash received. Keep agreed value, invoices, actual receipts and outstanding balances distinct.",
    steps: [
      ["Record the agreed value", "Separate accepted work from estimates and proposals that have not been approved."],
      ["Agree payment milestones early", "For larger projects, set out deposits or milestone payments, due dates and conditions before work begins."],
      ["Track invoices and receipts separately", "Record issue dates, due dates, amounts received and remaining balances. Reconcile against actual payment records."],
      ["Review costs and obligations", "Keep recurring costs, contractor commitments and other upcoming obligations visible."],
      ["Follow up consistently", "Use a polite, documented reminder process that refers to the agreed due date and amount."],
    ],
    note: "Core is an organizational aid, not accounting, tax or legal software. Keep formal books and seek qualified professional guidance when needed.",
  },
];

function Resources() {
  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
          <a href="/" aria-label="Core home" className="shrink-0"><BrandLogo markSize={36} /></a>
          <nav className="hidden items-center gap-6 text-[13px] font-semibold text-[var(--core-color-text-secondary)] md:flex" aria-label="Main navigation">
            <a href="/product" className="transition hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" className="transition hover:text-[var(--core-color-text-primary)]">Solutions</a>
            <a href="/resources" aria-current="page" className="text-[var(--core-color-accent-hover)]">Resources</a>
            <a href="/pricing" className="transition hover:text-[var(--core-color-text-primary)]">Pricing</a>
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
            <a href="/account" className="hidden text-[13px] font-semibold text-[var(--core-color-text-secondary)] transition hover:text-[var(--core-color-text-primary)] sm:inline-flex">Sign in</a>
            <a href="/account?mode=register" className="core-cta-button inline-flex min-h-10 items-center rounded-full px-5 text-[13px] font-bold">Create workspace <span className="ml-2">↗</span></a>
          </div>
        </div>
      </header>

      <section className="border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 pb-16 pt-16 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">The Core field notes</p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.06] tracking-[-.055em] sm:text-6xl">Better client work starts with a clearer system.</h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)] sm:text-lg">Practical guidance for independent creative professionals who want to price with confidence, agree on the work and keep delivery and cash flow under control.</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-2">
            {guides.map((guide) => <a key={guide.id} href={`#${guide.id}`} className="inline-flex min-h-10 items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-4 text-xs font-semibold text-[var(--core-color-text-secondary)] transition hover:border-[var(--core-color-accent)] hover:text-[var(--core-color-accent-hover)]">{guide.number} · {guide.category.toLowerCase()}</a>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10 lg:py-20">
        {guides.map((guide) => (
          <article id={guide.id} key={guide.id} className="scroll-mt-28 border-b border-[var(--core-color-border-default)] py-12 first:pt-4 last:border-0 sm:py-16">
            <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-24">
              <div className="max-w-md">
                <p className="text-[10px] font-bold tracking-[.18em] text-[var(--core-color-accent-hover)]">FIELD NOTE {guide.number} / {guide.category}</p>
                <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-4xl">{guide.title}</h2>
                <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)]">{guide.intro}</p>
              </div>
              <div>
                <ol className="space-y-7">
                  {guide.steps.map(([title, body], index) => (
                    <li key={title} className="grid grid-cols-[36px_1fr] gap-4">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--core-color-accent-subtle)] text-xs font-bold text-[var(--core-color-accent-hover)]">{index + 1}</span>
                      <div>
                        <h3 className="text-sm font-semibold">{title}</h3>
                        <p className="mt-2 text-sm leading-7 text-[var(--core-color-text-secondary)]">{body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <aside className="mt-9 border-l-2 border-[var(--core-color-accent)] bg-[var(--core-color-surface)] px-5 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Keep in mind</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">{guide.note}</p>
                </aside>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="bg-[var(--core-obsidian-void)] px-5 py-16 text-white sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#12BDB5]">Put the system into practice</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">Make the next step clear.</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/70">Bring enquiries, agreements, delivery and project money into one connected workspace.</p>
          </div>
          <a href="/account?mode=register" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-[var(--core-color-text-primary)] transition hover:bg-[#EAF0F8]">Create your workspace <span className="ml-2">↗</span></a>
        </div>
      </section>

      <footer className="bg-[var(--core-color-surface)] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 border-t border-[var(--core-color-border-default)] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><BrandLogo markSize={30} /><span className="text-xs font-semibold">Everything runs from the Core.</span></div>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-[var(--core-color-text-secondary)]" aria-label="Footer navigation">
            <a href="/product" className="hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" className="hover:text-[var(--core-color-text-primary)]">Solutions</a>
            <a href="/pricing" className="hover:text-[var(--core-color-text-primary)]">Pricing</a>
            <a href="/account" className="hover:text-[var(--core-color-text-primary)]">Sign in</a>
          </nav>
          <p className="text-[10px] text-[var(--core-color-text-secondary)]">© {new Date().getFullYear()} Core</p>
        </div>
      </footer>
    </main>
  );
}
