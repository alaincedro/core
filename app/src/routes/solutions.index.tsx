import { createFileRoute } from "@tanstack/react-router";
import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";

export const Route = createFileRoute("/solutions/")({
  head: () => ({
    meta: [
      { title: "Who Core is for — Core" },
      { name: "description", content: "CORE supports individuals, growing teams, departments and organizations that need to connect people, projects and everyday operations." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/solutions" }],
  }),
  component: Solutions,
});

const useCases = [
  {
    number: "01",
    title: "Individuals and independent professionals",
    description: "Organize personal work, customer relationships, commitments, projects and daily priorities without needing a full team structure.",
    flow: "Your work → Clear priorities → Progress",
  },
  {
    number: "02",
    title: "Growing teams",
    description: "Coordinate shared projects, tasks, deadlines, handovers and responsibilities as more people contribute to the same work.",
    flow: "People → Responsibilities → Delivery",
  },
  {
    number: "03",
    title: "Departments and business units",
    description: "Give each group a clearer view of its work while keeping relevant records and responsibilities connected across the organization.",
    flow: "Teams → Shared processes → Visibility",
  },
  {
    number: "04",
    title: "Organizations and project-based businesses",
    description: "Connect customers, proposals, projects, organization structure, access and operational records in one working system.",
    flow: "Relationships → Agreements → Operations",
  },
];

function Solutions() {
  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <MarketingHeader activePath="/solutions" />

      <section className="bg-[var(--core-color-surface)] px-5 pb-16 pt-16 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Who Core is for</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.06] tracking-[-.035em] sm:text-6xl">Built for the way people and organizations work.</h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-[var(--core-color-text-secondary)] sm:text-lg">From an individual managing several priorities to an organization coordinating teams and departments, CORE helps bring the moving parts of work into one connected place.</p>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Workflows, not industry templates</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.035em] sm:text-5xl">The same business questions, connected.</h2>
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
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent)]">A better daily rhythm</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-5xl">Less searching. More moving forward.</h2>
          </div>
          <div className="max-w-2xl">
            <p className="text-base leading-8 text-white/70">Start the day with a clear view of the follow-ups, tasks, decisions and balances that deserve attention. Then move directly to the record and workflow behind each one.</p>
            <a href="/product" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[var(--core-color-accent)]">See how the product works <span>↗</span></a>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-.035em] sm:text-4xl">Make the next step easier to see.</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--core-color-text-secondary)]">Explore the available plans or create a workspace to see the capabilities currently released.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/pricing" className="inline-flex min-h-11 items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 text-sm font-semibold hover:border-[var(--core-color-accent)]">View plans</a>
            <a href="/account" className="core-cta-button inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold">Open CORE <span className="ml-2">↗</span></a>
          </div>
        </div>
      </section>

      <MarketingFooter />    </main>
  );
}
