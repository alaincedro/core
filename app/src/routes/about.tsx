import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { MarketingFooter } from "@/components/marketing-footer";

export const Route = createFileRoute("/about")({
  head: () => ({
    links: [{ rel: "canonical", href: "https://core.crt.rw/about" }],
    meta: [
      { title: "About CORE — Why we exist" },
      { name: "description", content: "Learn why CORE exists: to make good work easier to run, from the first conversation to the final payment." },
      { property: "og:title", content: "About CORE — Why we exist" },
      { property: "og:description", content: "A clearer way to bring the work of a business together." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <main className="min-h-dvh bg-[var(--core-color-surface)] text-[var(--core-color-text-primary)]">
      <header className="border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-10">
          <a href="/" aria-label="CORE home"><BrandLogo markSize={36} /></a>
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[var(--core-color-text-secondary)] md:flex" aria-label="Main navigation">
            <a href="/product" className="hover:text-[var(--core-color-text-primary)]">Product</a>
            <a href="/solutions" className="hover:text-[var(--core-color-text-primary)]">Solutions</a>
            <a href="/resources" className="hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/about" aria-current="page" className="font-semibold text-[var(--core-color-text-primary)]">Company</a>
            <a href="/pricing" className="hover:text-[var(--core-color-text-primary)]">Pricing</a>
          </nav>
          <details className="relative md:hidden">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--core-color-border-default)] px-3.5 text-xs font-semibold text-[var(--core-color-text-primary)] marker:hidden">Explore <span aria-hidden="true">⌄</span></summary>
            <nav aria-label="Mobile main navigation" className="absolute right-0 top-full z-50 mt-2 grid w-64 gap-1 rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-3 shadow-xl">
              <a href="/product" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Product</a>
              <a href="/solutions" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Solutions</a>
              <a href="/resources" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Resources</a>
              <a href="/about" aria-current="page" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[var(--core-color-accent-hover)] hover:bg-[var(--core-color-canvas)]">Company</a>
              <a href="/pricing" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Pricing</a>
              <a href="/account" className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-[var(--core-color-canvas)]">Sign in</a>
            </nav>
          </details>
          <a href="/account" className="inline-flex min-h-11 items-center rounded-full bg-[var(--core-obsidian-void)] px-5 text-[13px] font-semibold text-white transition hover:bg-[var(--core-emerald-hover)]">Open CORE ↗</a>
        </div>
      </header>

      <section className="px-5 pb-20 pt-20 sm:px-8 sm:pb-28 sm:pt-28">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[var(--core-color-text-muted)]">About CORE</p>
          <h1 className="mt-8 max-w-5xl font-serif text-5xl font-medium leading-[1.04] tracking-[-.065em] sm:text-6xl lg:text-[5.5rem]">Good work deserves a better way to run.</h1>
          <p className="mt-9 max-w-2xl text-lg leading-8 text-[var(--core-color-text-secondary)]">Businesses are built through relationships, promises kept and work delivered. But the systems behind that work are often scattered. CORE exists to bring them together.</p>
        </div>
      </section>

      <section className="bg-[var(--core-obsidian-void)] px-5 py-20 text-white sm:px-8 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.55fr_1.45fr]">
          <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-white/55">Our mission</p>
          <div><h2 className="max-w-5xl font-serif text-4xl font-medium leading-[1.12] tracking-[-.05em] sm:text-5xl lg:text-6xl">To connect the people, plans, and work that move businesses forward.</h2><p className="mt-8 max-w-2xl text-base leading-8 text-white/65">We believe people do their best work when the details support the work, not distract from it. CORE brings client relationships, agreements, delivery and business records into one connected workspace, making it easier to see what is happening and act on what comes next.</p></div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[var(--core-color-text-muted)]">Why we are building CORE</p><h2 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-[-.05em] sm:text-5xl">The work is connected. The tools should be, too.</h2></div>
          <div className="space-y-7 text-base leading-8 text-[var(--core-color-text-secondary)]">
            <p>A client enquiry leads to a conversation. A conversation becomes a proposal. A proposal becomes a project. A project involves people, decisions, deadlines, costs and payments.</p>
            <p>Yet these details often live in separate tools, files and messages. Important context gets lost between steps, and running the business becomes another job of its own.</p>
            <p>CORE is being built around that complete journey: one connected workspace for the relationships, agreements, delivery and records that keep a business moving.</p>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[var(--core-color-text-muted)]">What guides us</p>
          <div className="mt-9 grid gap-9 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Clarity over complexity", "Make the next step easier to see. Keep information useful, understandable and close to the work."],
              ["Connection over fragmentation", "Design around the full journey, not isolated features or disconnected records."],
              ["Progress over busywork", "Technology should reduce the effort of running work, leaving more room for the work itself."],
            ].map(([title, description], i) => <article key={title} className="border-t border-[var(--core-color-border-default)] pt-5"><span className="text-[11px] font-semibold text-[var(--core-color-text-muted)]">0{i + 1}</span><h3 className="mt-5 text-xl font-semibold tracking-[-.03em]">{title}</h3><p className="mt-3 text-sm leading-7 text-[var(--core-color-text-secondary)]">{description}</p></article>)}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 text-center sm:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl"><h2 className="text-4xl font-semibold leading-[1.1] tracking-[-.055em] sm:text-5xl">Everything runs from the Core.</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[var(--core-color-text-secondary)]">A connected foundation for the work you do and the business you are building.</p><a href="/product" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold underline decoration-[var(--core-color-border-strong)] underline-offset-4 hover:text-[var(--core-color-accent-hover)]">Explore the product ↗</a></div>
      </section>
      <MarketingFooter />
    </main>
  );
}
