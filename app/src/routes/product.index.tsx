import { createFileRoute } from "@tanstack/react-router";
import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";

export const Route = createFileRoute("/product/")({
  head: () => ({
    meta: [
      { title: "The CORE platform — Work, connected" },
      { name: "description", content: "Explore how CORE connects people, customers, projects, teams, responsibilities and business operations." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/product" }],
  }),
  component: Product,
});

const stages = [
  ["01", "Bring information together", "Keep people, customers, requests, records and ongoing work organized in one connected workspace."],
  ["02", "Make plans and responsibilities clear", "Turn requests and priorities into proposals, projects, tasks and assigned responsibilities."],
  ["03", "Coordinate work across the organization", "Connect teams, milestones, timelines, decisions and the tools people need to move work forward."],
  ["04", "Understand what is happening", "Keep activity, time, costs and recorded payments close to the work so people can make informed decisions."],
];

function Product() {
  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <MarketingHeader activePath="/product" />

      <section className="bg-[var(--core-color-surface)] px-5 pb-16 pt-16 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="mx-auto grid max-w-7xl items-end gap-12 lg:grid-cols-[1fr_.75fr]">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">The Core product</p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.06] tracking-[-.035em] sm:text-6xl">One connected place to understand and move work forward.</h1>
          </div>
          <div className="max-w-xl pb-1">
            <p className="text-base leading-8 text-[var(--core-color-text-secondary)]">CORE brings the everyday parts of work into a shared system: people, customers, projects, responsibilities, organization access and business records. Use the capabilities that fit how you work, whether independently or across a team.</p>
            <a href="/solutions" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[var(--core-color-accent-hover)] hover:gap-3">Explore who CORE supports <span>↗</span></a>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">One connected loop</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-5xl">The context moves with the work.</h2>
            <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)]">A responsibility should stay connected to its owner. A decision should stay connected to the work it changes. CORE is designed to make those relationships easier to follow.</p>
          </div>
          <div className="mt-12 grid gap-0 border-y border-[var(--core-color-border-default)] md:grid-cols-2">
            {stages.map(([number, title, description], index) => (
              <article key={number} className={`grid grid-cols-[52px_1fr] gap-5 py-8 sm:gap-8 sm:py-10 ${index % 2 === 0 ? "md:pr-10" : "md:border-l md:border-[var(--core-color-border-default)] md:pl-10"} ${index > 1 ? "border-t border-[var(--core-color-border-default)]" : ""}`}>
                <span className="pt-1 text-xs font-bold tracking-[.15em] text-[var(--core-color-accent-hover)]">{number}</span>
                <div>
                  <h3 className="text-xl font-semibold tracking-[-.03em]">{title}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--core-color-text-secondary)]">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--core-obsidian-void)] px-5 py-16 text-white sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent)]">My Day</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-5xl">Open Core. Know what matters today.</h2>
          </div>
          <div className="max-w-2xl">
            <p className="text-base leading-8 text-white/70">My Day is designed to be the daily command center: a focused view of the next useful actions drawn from the records already in your workspace.</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {["Follow-ups that need attention", "Tasks and project deadlines", "Client decisions and scope changes", "Outstanding balances to review"].map((item) => (
                <li key={item} className="flex items-start gap-3 border-t border-white/15 pt-4 text-sm leading-6 text-white/85"><span className="mt-1 text-[var(--core-color-accent)]">↗</span>{item}</li>
              ))}
            </ul>
            <p className="mt-7 text-xs leading-6 text-white/50">Items are based on information recorded in your workspace. Core does not invent client activity, payment status or deadlines.</p>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Explore the experience</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.035em] sm:text-4xl">A clearer view of how work fits together.</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--core-color-text-secondary)]">Read practical field notes, see how the plans are structured, or create a workspace and explore the capabilities available today.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/resources" className="inline-flex min-h-11 items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 text-sm font-semibold hover:border-[var(--core-color-accent)]">Read resources</a>
            <a href="/pricing" className="core-cta-button inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold">View plans <span className="ml-2">↗</span></a>
          </div>
        </div>
      </section>

      <MarketingFooter />    </main>
  );
}
