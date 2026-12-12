import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/solutions")({
  head: () => ({
    meta: [
      { title: "Who Core is for — Core" },
      { name: "description", content: "A connected client-work system for independent photographers, videographers, designers and creative service professionals." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/solutions" }],
  }),
  component: Solutions,
});

const useCases = [
  {
    number: "01",
    title: "Photography and video",
    description: "Keep new enquiries, shoot briefs, quotations, production milestones, delivery dates, revisions and project costs connected.",
    flow: "Enquiry → Quote → Production → Delivery",
  },
  {
    number: "02",
    title: "Design and creative services",
    description: "Move from a client brief to a clear proposal, track approved scope changes, organize focused work and understand the time behind each project.",
    flow: "Brief → Proposal → Design work → Handover",
  },
  {
    number: "03",
    title: "Independent studios",
    description: "Bring client relationships, project responsibilities, delivery priorities and business records into one operating view as the studio grows.",
    flow: "Clients → Agreements → Team delivery → Review",
  },
];

function Solutions() {
  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
          <a href="/" aria-label="Core home"><BrandLogo markSize={36} /></a>
          <nav className="hidden items-center gap-6 text-[13px] font-semibold text-[var(--core-color-text-secondary)] md:flex" aria-label="Main navigation">
            <a href="/product" className="hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" aria-current="page" className="text-[var(--core-color-accent-hover)]">Solutions</a>
            <a href="/resources" className="hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/pricing" className="hover:text-[var(--core-color-text-primary)]">Pricing</a>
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
            <a href="/account?mode=register" className="core-cta-button inline-flex min-h-10 items-center rounded-full px-5 text-[13px] font-bold">Create workspace <span className="ml-2">↗</span></a>
          </div>
        </div>
      </header>

      <section className="bg-[var(--core-color-surface)] px-5 pb-16 pt-16 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Who Core is for</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-.06em] sm:text-6xl">Built around the reality of independent client work.</h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)] sm:text-lg">Core is designed first for creative professionals who manage direct client relationships and project-based work. It gives the business side of that work a clearer home.</p>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Workflows, not industry templates</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.05em] sm:text-5xl">The same business questions, connected.</h2>
            <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)]">Who needs a reply? What did we agree to? What is due next? How much time and cost has gone into the work? What has actually been paid? Core brings those questions closer to the records that answer them.</p>
          </div>
          <div className="mt-12 divide-y divide-[var(--core-color-border-default)] border-y border-[var(--core-color-border-default)]">
            {useCases.map((item) => (
              <article key={item.number} className="grid gap-6 py-9 sm:grid-cols-[64px_1fr_.8fr] sm:gap-10 sm:py-12">
                <span className="text-xs font-bold tracking-[.16em] text-[var(--core-color-accent-hover)]">{item.number}</span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-[-.035em]">{item.title}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--core-color-text-secondary)]">{item.description}</p>
                </div>
                <div className="self-start rounded-xl bg-[var(--core-color-surface)] px-4 py-4 text-xs font-semibold leading-6 text-[var(--core-color-text-secondary)] sm:mt-1">{item.flow}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--core-obsidian-void)] px-5 py-16 text-white sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.85fr_1.15fr]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#12BDB5]">A better daily rhythm</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.05em] sm:text-5xl">Less searching. More moving forward.</h2>
          </div>
          <div className="max-w-2xl">
            <p className="text-base leading-8 text-white/70">Start the day with a clear view of the follow-ups, tasks, decisions and balances that deserve attention. Then move directly to the record and workflow behind each one.</p>
            <a href="/product" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#12BDB5]">See how the product works <span>↗</span></a>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-.05em] sm:text-4xl">Make the next client action easier to see.</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--core-color-text-secondary)]">Explore the available plans or create a workspace to see the capabilities currently released.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/pricing" className="inline-flex min-h-11 items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 text-sm font-semibold hover:border-[var(--core-color-accent)]">View plans</a>
            <a href="/account?mode=register" className="core-cta-button inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold">Create workspace <span className="ml-2">↗</span></a>
          </div>
        </div>
      </section>

      <footer className="bg-[var(--core-color-surface)] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 border-t border-[var(--core-color-border-default)] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><BrandLogo markSize={30} /><span className="text-xs font-semibold">Everything runs from the Core.</span></div>
          <nav className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-[var(--core-color-text-secondary)]" aria-label="Footer navigation">
            <a href="/product" className="hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/resources" className="hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/pricing" className="hover:text-[var(--core-color-text-primary)]">Pricing</a>
            <a href="/account" className="hover:text-[var(--core-color-text-primary)]">Sign in</a>
          </nav>
          <p className="text-[10px] text-[var(--core-color-text-secondary)]">© {new Date().getFullYear()} Core</p>
        </div>
      </footer>
    </main>
  );
}
