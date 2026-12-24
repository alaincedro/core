import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";

export type MarketingDetailPageProps = {
  activePath: string;
  eyebrow: string;
  title: string;
  intro: string;
  promise: string;
  sections: { number: string; title: string; body: string; points: string[] }[];
  related: { label: string; href: string }[];
};

export function MarketingDetailPage({ activePath, eyebrow, title, intro, promise, sections, related }: MarketingDetailPageProps) {
  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <MarketingHeader activePath={activePath} />
      <section className="bg-[var(--core-obsidian-void)] px-5 pb-20 pt-20 text-white sm:px-8 sm:pb-28 sm:pt-28 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#34D399]">{eyebrow}</p>
          <h1 className="mt-6 max-w-5xl text-4xl font-semibold leading-[1.06] tracking-[-.035em] sm:text-6xl lg:text-7xl">{title}</h1>
          <p className="mt-8 max-w-2xl text-base leading-8 text-white/70 sm:text-lg">{intro}</p>
          <p className="mt-8 max-w-2xl border-l-2 border-[var(--core-color-accent)] pl-5 text-sm leading-7 text-white/85">{promise}</p>
        </div>
      </section>
      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-[.7fr_1.3fr]">
            <div className="max-w-md">
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Designed around real work</p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.035em] sm:text-4xl">Less switching. More forward motion.</h2>
              <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)]">CORE keeps the context around a job connected, so people can understand what has happened, what is agreed and what needs attention next.</p>
            </div>
            <div className="border-y border-[var(--core-color-border-default)]">
              {sections.map((section) => (
                <article key={section.number} className="grid gap-5 border-b border-[var(--core-color-border-default)] py-8 last:border-0 sm:grid-cols-[52px_1fr] sm:gap-8 sm:py-10">
                  <span className="text-xs font-bold tracking-[.15em] text-[var(--core-color-accent-hover)]">{section.number}</span>
                  <div>
                    <h3 className="text-xl font-semibold tracking-[-.03em]">{section.title}</h3>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--core-color-text-secondary)]">{section.body}</p>
                    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                      {section.points.map((point) => <li key={point} className="flex gap-3 text-sm leading-6 text-[var(--core-color-text-secondary)]"><span className="text-[var(--core-color-accent-hover)]">↗</span>{point}</li>)}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="border-y border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 py-14 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Continue exploring</p><h2 className="mt-3 text-2xl font-semibold tracking-[-.04em]">See how the rest of CORE fits together.</h2></div>
          <div className="flex flex-wrap gap-3">{related.map((item) => <a key={item.href} href={item.href} className="inline-flex min-h-11 items-center rounded-full border border-[var(--core-color-border-default)] px-5 text-sm font-semibold transition hover:border-[var(--core-color-accent)]">{item.label}</a>)}</div>
        </div>
      </section>
      <MarketingFooter />
    </main>
  );
}
