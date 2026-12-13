import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";

type PublicStatus = { accountRegistrationEnabled?: boolean };

export const Route = createFileRoute("/product")({
  head: () => ({
    meta: [
      { title: "The Core product — Client work, connected" },
      { name: "description", content: "See how Core connects enquiries, clients, quotes, project delivery, time, costs and payment records." },
    ],
    links: [{ rel: "canonical", href: "https://core.crt.rw/product" }],
  }),
  component: Product,
});

const stages = [
  ["01", "Capture the enquiry", "Keep the prospect, brief, opportunity and next follow-up together. Start with a clear record instead of scattered notes."],
  ["02", "Agree on the work", "Build a proposal or itemized quotation around the deliverables, scope, price and expectations the client can review."],
  ["03", "Deliver against the agreement", "Turn accepted work into a project. Organize tasks, milestones, timelines, time and approved scope changes."],
  ["04", "Understand the project money", "Keep project value, expenses, time and manually recorded payments visible so the business context stays close to delivery."],
];

function Product() {
  const [registrationEnabled, setRegistrationEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Account status unavailable");
        return (await response.json()) as PublicStatus;
      })
      .then((value) => { if (active) setRegistrationEnabled(Boolean(value.accountRegistrationEnabled)); })
      .catch(() => { if (active) setRegistrationEnabled(false); });
    return () => { active = false; };
  }, []);
  const accountHref = registrationEnabled ? "/account?mode=register" : "/account";
  const accountLabel = registrationEnabled ? "Create workspace" : "Open CORE";
  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
      <MarketingHeader activePath="/product" />

      <section className="bg-[var(--core-color-surface)] px-5 pb-16 pt-16 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="mx-auto grid max-w-7xl items-end gap-12 lg:grid-cols-[1fr_.75fr]">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">The Core product</p>
            <h1 className="mt-5 font-serif text-4xl font-medium leading-[1.04] tracking-[-.06em] sm:text-6xl">Your client work, from first enquiry to final delivery.</h1>
          </div>
          <div className="max-w-xl pb-1">
            <p className="text-base leading-8 text-[var(--core-color-text-secondary)]">Core connects the commercial and delivery work behind an independent creative business. Keep the client, agreement, project and money records close—then start each day knowing what needs attention.</p>
            <a href="/solutions" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[var(--core-color-accent-hover)] hover:gap-3">See who Core is designed for <span>↗</span></a>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">One connected loop</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.05em] sm:text-5xl">The context moves with the work.</h2>
            <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)]">A client conversation should not disappear when a quote is sent. An approved change should not get lost when delivery starts. Core is designed to keep each stage connected.</p>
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
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#059669]">My Day</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.05em] sm:text-5xl">Open Core. Know what matters today.</h2>
          </div>
          <div className="max-w-2xl">
            <p className="text-base leading-8 text-white/70">My Day is designed to be the daily command center: a focused view of the next useful actions drawn from the records already in your workspace.</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {["Follow-ups that need attention", "Tasks and project deadlines", "Client decisions and scope changes", "Outstanding balances to review"].map((item) => (
                <li key={item} className="flex items-start gap-3 border-t border-white/15 pt-4 text-sm leading-6 text-white/85"><span className="mt-1 text-[#059669]">↗</span>{item}</li>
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
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">A system for the work behind the work.</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--core-color-text-secondary)]">Read practical field notes, see how the plans are structured, or create a workspace and explore the capabilities available today.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/resources" className="inline-flex min-h-11 items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-5 text-sm font-semibold hover:border-[var(--core-color-accent)]">Read the field notes</a>
            <a href="/pricing" className="core-cta-button inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold">View plans <span className="ml-2">↗</span></a>
          </div>
        </div>
      </section>

      <MarketingFooter />    </main>
  );
}
