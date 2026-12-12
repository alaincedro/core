import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type PublicBillingStatus = { accountRegistrationEnabled?: boolean; monthlyPlanEnabled?: boolean; yearlyPlanEnabled?: boolean; proMonthlyPrice?: string | null; proYearlyPrice?: string | null };

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "canonical", href: "https://core.crt.rw/" }],
    meta: [
      { title: "Core — The daily operating system for client work" },
      {
        name: "description",
        content:
          "Keep client relationships, proposals, projects, delivery and payment records connected. See what needs attention today and move each engagement forward.",
      },
      { property: "og:title", content: "Core — One connected workspace for your business" },
      {
        property: "og:description",
        content:
          "From the first enquiry to the final delivery, keep the client, scope, work and money records connected with Core.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Index,
});

const platformAreas = [
  {
    number: "01",
    name: "Customer relationships",
    eyebrow: "CRM",
    description:
      "Keep people, organizations, contact details, opportunities and relationship activity in one shared place.",
    outcome: "Know who you are working with and what needs attention.",
  },
  {
    number: "02",
    name: "Proposals and quotations",
    eyebrow: "AGREE",
    description:
      "Prepare proposals and itemized quotations, share them for review, and keep the decision connected to the work.",
    outcome: "Make scope, pricing and client decisions easier to follow.",
  },
  {
    number: "03",
    name: "Projects and delivery",
    eyebrow: "DELIVER",
    description:
      "Organize approved work with budgets, milestones, priorities, timelines, dependencies and scope changes.",
    outcome: "Give every commitment a visible plan.",
  },
  {
    number: "04",
    name: "Tasks and team coordination",
    eyebrow: "COORDINATE",
    description:
      "Assign owners, set due dates and keep daily priorities and follow-ups visible across the team.",
    outcome: "Make the next action clear to the people doing the work.",
  },
  {
    number: "05",
    name: "Business and financial records",
    eyebrow: "UNDERSTAND",
    description:
      "Track project value, expenses and manually recorded payments, then review project performance.",
    outcome: "Keep the business context close to the work.",
  },
  {
    number: "06",
    name: "Workspaces and roles",
    eyebrow: "WORK TOGETHER",
    description:
      "Use a private workspace or invite people into a shared organization workspace with memberships and roles.",
    outcome: "Bring the right people into the same operating picture.",
  },
];

const workflow = [
  {
    number: "01",
    title: "Capture the opportunity",
    description:
      "Create a customer record, keep the conversation context and make the next step visible.",
    label: "CUSTOMER",
  },
  {
    number: "02",
    title: "Make the agreement clear",
    description:
      "Set out the scope and price in a proposal or quotation, then keep the response with the record.",
    label: "PROPOSAL",
  },
  {
    number: "03",
    title: "Turn the agreement into action",
    description:
      "Organize the project, break delivery into tasks and milestones, and assign responsibility.",
    label: "PROJECT",
  },
  {
    number: "04",
    title: "Keep the business in view",
    description:
      "Review progress, expenses, project value and payments your team has recorded.",
    label: "OVERVIEW",
  },
];

const audiences = [
  {
    title: "Businesses",
    description:
      "Connect customer relationships, commercial work, delivery and operational records.",
  },
  {
    title: "Teams",
    description:
      "Give people shared context, clear responsibilities and a view of what is moving.",
  },
  {
    title: "Projects",
    description:
      "Bring scope, budgets, milestones, tasks and delivery information together.",
  },
  {
    title: "Organizations",
    description:
      "Create a structured workspace for the way your organization operates.",
  },
];

const faqs = [
  {
    question: "Who is Core built for?",
    answer:
      "Core is designed as a flexible workspace for businesses, teams, projects and organizations. It is not limited to one industry or one type of work.",
  },
  {
    question: "What can I manage in Core?",
    answer:
      "Core brings customer records, proposals and quotations, projects, tasks, team workspaces and business financial records into one connected environment.",
  },
  {
    question: "Can I start on my own and add a team later?",
    answer:
      "Yes. You can begin in a private workspace and use an organization workspace when you are ready to work with others.",
  },
  {
    question: "Does Core process card payments?",
    answer:
      "Not currently. Core lets you record payments and expenses for business visibility; it is not a card-payment processor.",
  },
  {
    question: "Does a quotation from Core certify a tax invoice?",
    answer:
      "No. Quotation calculations use the tax rate entered by the user. They do not certify a tax invoice or replace your applicable accounting and tax requirements.",
  },
];

function Index() {
  const [billing, setBilling] = useState<PublicBillingStatus>({});
  const [activeMenu, setActiveMenu] = useState<"product" | "solutions" | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Pricing status unavailable");
        return (await response.json()) as PublicBillingStatus;
      })
      .then((value) => { if (active) setBilling(value); })
      .catch(() => { if (active) setBilling({}); });
    return () => { active = false; };
  }, []);
  const registrationEnabled = Boolean(billing.accountRegistrationEnabled);
  const accountActionHref = registrationEnabled ? "/account?mode=register" : "/account";
  const accountActionLabel = registrationEnabled ? "Create your workspace" : "Sign in to Core";
  const monthlyEnabled = Boolean(billing.monthlyPlanEnabled);
  const yearlyEnabled = Boolean(billing.yearlyPlanEnabled);
  const paidCheckoutEnabled = monthlyEnabled || yearlyEnabled;

  return (
    <main className="min-h-dvh overflow-hidden bg-[var(--core-color-surface)] text-[var(--core-color-text-primary)]">
      <header
        className="sticky top-0 z-40 border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]/95 backdrop-blur-xl"
        onMouseLeave={() => setActiveMenu(null)}
        onKeyDown={(event) => { if (event.key === "Escape") setActiveMenu(null); }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-10">
          <a href="/" aria-label="Core home" className="shrink-0 transition-opacity hover:opacity-80" onClick={() => setActiveMenu(null)}>
            <BrandLogo markSize={38} />
          </a>
          <nav className="hidden items-center gap-1 text-[13px] font-semibold text-[var(--core-color-text-secondary)] lg:flex" aria-label="Main navigation">
            <button type="button" aria-expanded={activeMenu === "product"} aria-haspopup="true" aria-controls="core-product-menu" onMouseEnter={() => setActiveMenu("product")} onFocus={() => setActiveMenu("product")} onClick={() => setActiveMenu(activeMenu === "product" ? null : "product")} className={`rounded-full px-4 py-2.5 transition hover:bg-[var(--core-color-canvas)] hover:text-[var(--core-color-text-primary)] ${activeMenu === "product" ? "bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]" : ""}`}>
              Product <span className="ml-1 text-[10px]">⌄</span>
            </button>
            <button type="button" aria-expanded={activeMenu === "solutions"} aria-haspopup="true" aria-controls="core-solutions-menu" onMouseEnter={() => setActiveMenu("solutions")} onFocus={() => setActiveMenu("solutions")} onClick={() => setActiveMenu(activeMenu === "solutions" ? null : "solutions")} className={`rounded-full px-4 py-2.5 transition hover:bg-[var(--core-color-canvas)] hover:text-[var(--core-color-text-primary)] ${activeMenu === "solutions" ? "bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]" : ""}`}>
              Solutions <span className="ml-1 text-[10px]">⌄</span>
            </button>
            <a href="/resources" onMouseEnter={() => setActiveMenu(null)} onFocus={() => setActiveMenu(null)} className="rounded-full px-4 py-2.5 transition hover:bg-[var(--core-color-canvas)] hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/pricing" onMouseEnter={() => setActiveMenu(null)} onFocus={() => setActiveMenu(null)} onClick={() => setActiveMenu(null)} className="rounded-full px-4 py-2.5 transition hover:bg-[var(--core-color-canvas)] hover:text-[var(--core-color-text-primary)]">Pricing</a>
          </nav>
          <details className="relative lg:hidden">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-[var(--core-color-border-default)] px-3.5 text-xs font-semibold text-[#30332F] marker:hidden">
              Explore <span aria-hidden="true">⌄</span>
            </summary>
            <nav aria-label="Mobile main navigation" className="absolute right-0 top-full z-50 mt-2 grid max-h-[75dvh] w-72 gap-1 overflow-y-auto rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-3 shadow-xl">
              <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-secondary)]">Product</p>
              {platformAreas.map((area) => (
                <a key={area.number} href={`#platform-area-${area.number}`} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--core-color-text-primary)] hover:bg-[var(--core-color-canvas)]">
                  {area.name}
                </a>
              ))}
              <a href="#workflow" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[var(--core-color-accent-hover)] hover:bg-[var(--core-color-canvas)]">See how everything connects ↗</a>
              <div className="my-1 border-t border-[var(--core-color-border-default)]" />
              <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-text-secondary)]">Solutions</p>
              {audiences.map((item, index) => (
                <a key={item.title} href={`#audience-${index + 1}`} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--core-color-text-primary)] hover:bg-[var(--core-color-canvas)]">{item.title}</a>
              ))}
              <a href="/resources" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--core-color-text-primary)] hover:bg-[var(--core-color-canvas)]">Resources</a>
              <a href="#pricing" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--core-color-text-primary)] hover:bg-[var(--core-color-canvas)]">Pricing</a>
              <a href="/account" onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--core-color-text-primary)] hover:bg-[var(--core-color-canvas)]">Sign in</a>
            </nav>
          </details>
          <div className="flex items-center gap-3">
            <a href="/account" className="hidden px-3 py-2 text-[13px] font-semibold text-[var(--core-color-text-secondary)] transition hover:text-[var(--core-color-text-primary)] sm:inline-flex">Sign in</a>
            <a href={accountActionHref} className="fos-primary-button core-cta-button inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold">
              {registrationEnabled ? "Create workspace" : "Sign in"} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        {activeMenu && (
          <div className="absolute left-0 right-0 top-full hidden px-5 pb-5 lg:block" onMouseEnter={() => setActiveMenu(activeMenu)}>
            <div id={activeMenu === "product" ? "core-product-menu" : "core-solutions-menu"} className="mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] shadow-[0_24px_80px_rgba(9,10,12,.16)]">
              {activeMenu === "product" ? (
                <div className="grid grid-cols-[1fr_280px]">
                  <div className="p-7 xl:p-9">
                    <div className="mb-6 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">Explore the platform</p>
                        <h2 className="mt-2 text-xl font-semibold tracking-[-.035em]">Everything connected to the work.</h2>
                      </div>
                      <a href="/product" onClick={() => setActiveMenu(null)} className="text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">Explore the product ↗</a>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                      {platformAreas.map((area) => (
                        <a key={area.number} href={`#platform-area-${area.number}`} onClick={() => setActiveMenu(null)} className="group rounded-xl p-3 transition hover:bg-[var(--core-color-canvas)]">
                          <div className="flex items-center gap-2">
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--core-color-accent-subtle)] text-[10px] font-bold text-[var(--core-color-accent-hover)]">{area.number}</span>
                            <span className="text-[13px] font-semibold text-[var(--core-color-text-primary)] group-hover:text-[var(--core-color-accent-hover)]">{area.name}</span>
                          </div>
                          <p className="mt-2 pl-10 text-[11px] leading-5 text-[var(--core-color-text-secondary)]">{area.outcome}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                  <aside className="flex flex-col justify-between bg-[var(--core-obsidian-void)] p-7 text-white xl:p-9">
                    <div>
                      <span className="inline-flex rounded-full border border-white/15 bg-white/[.06] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.16em] text-[#A7E4CC]">The CORE advantage</span>
                      <h3 className="mt-5 text-2xl font-semibold leading-tight tracking-[-.04em]">The handoff is where work gets lost. CORE keeps the context connected.</h3>
                      <p className="mt-4 text-xs leading-6 text-[#C0CAD9]">Move from customer conversations to agreements, delivery and business records without losing the thread.</p>
                    </div>
                    <a href="/product" onClick={() => setActiveMenu(null)} className="mt-8 inline-flex items-center gap-2 text-xs font-bold text-[#A7E4CC] hover:text-white">Explore the product <span aria-hidden="true">↗</span></a>
                  </aside>
                </div>
              ) : (
                <div className="grid grid-cols-[1fr_280px]">
                  <div className="p-7 xl:p-9">
                    <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">Built around the way work happens</p>
                    <h2 className="mt-2 text-xl font-semibold tracking-[-.035em]">A clearer operating picture for every kind of team.</h2>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      {audiences.map((item, index) => (
                        <a key={item.title} href={`#audience-${index + 1}`} onClick={() => setActiveMenu(null)} className="group rounded-xl border border-[var(--core-color-border-default)] p-4 transition hover:border-[var(--core-color-accent)] hover:bg-[var(--core-color-canvas)]">
                          <span className="text-[10px] font-bold text-[var(--core-color-accent-hover)]">0{index + 1}</span>
                          <h3 className="mt-2 text-sm font-semibold group-hover:text-[var(--core-color-accent-hover)]">{item.title}</h3>
                          <p className="mt-1.5 text-[11px] leading-5 text-[var(--core-color-text-secondary)]">{item.description}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                  <aside className="flex flex-col justify-between bg-[var(--core-color-canvas)] p-7 xl:p-9">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Start with what you need</p>
                      <h3 className="mt-4 text-2xl font-semibold leading-tight tracking-[-.04em]">Start focused. Expand when your work does.</h3>
                      <p className="mt-4 text-xs leading-6 text-[var(--core-color-text-secondary)]">Begin with a private workspace, then bring your team into a shared way of working when you are ready.</p>
                    </div>
                    <a href={accountActionHref} onClick={() => setActiveMenu(null)} className="mt-8 inline-flex items-center gap-2 text-xs font-bold text-[var(--core-color-accent-hover)]"> {accountActionLabel} <span aria-hidden="true">↗</span></a>
                  </aside>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <section className="relative isolate overflow-hidden bg-[var(--core-obsidian-void)] text-[var(--core-color-text-inverse)]">
        <div className="pointer-events-none absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-[var(--core-color-accent)]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-72 left-[28%] h-[36rem] w-[36rem] rounded-full bg-[var(--core-color-accent)]/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[.92fr_1.08fr] lg:px-10 lg:pb-28 lg:pt-24">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[var(--core-color-surface)]/[.06] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#A7E4CC]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-accent)]" />
              The daily operating system for client work
            </div>
            <h1 className="max-w-2xl text-[2.8rem] font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl lg:text-[4.35rem]">
              Know what matters
              <br />
              <span className="text-[var(--core-color-accent)]">today.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#C0CAD9] sm:text-lg">
              Core helps independent creative professionals keep client work moving—from the first enquiry and proposal to delivery, time, costs and payment follow-up. Open Core, see what matters today, and take the next useful action.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href={accountActionHref} className="inline-flex items-center gap-3 rounded-full bg-[var(--core-color-surface)] px-7 py-4 text-sm font-bold text-[var(--core-color-text-primary)] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#E6F4EF]">
                {accountActionLabel} <span aria-hidden="true">↗</span>
              </a>
              <a href="#workflow" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-4 text-sm font-semibold text-[var(--core-color-text-inverse)] transition hover:bg-[var(--core-color-surface)]/10">
                See how it works
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#AAB8CA]">
              <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-accent)]" /> Start with a private workspace</span>
              <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-accent)]" /> Add your team when ready</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[660px]">
            <div className="absolute -inset-5 rounded-[2rem] bg-[var(--core-color-accent)]/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.35rem] border border-white/15 bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)] shadow-[0_35px_100px_rgba(0,0,0,.38)]">
              <div className="flex items-center justify-between border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-3">
                  <BrandLogo compact markSize={28} />
                  <div>
                    <p className="text-xs font-bold">My Day</p>
                    <p className="mt-0.5 text-[10px] text-[var(--core-color-text-secondary)]">Illustrative product view</p>
                  </div>
                </div>
                <span className="rounded-full bg-[#EDF7F2] px-3 py-1.5 text-[10px] font-semibold text-[var(--core-color-accent-hover)]">Your day, in focus</span>
              </div>
              <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[148px_1fr]">
                <aside className="border-r border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-3 py-4 sm:px-4">
                  <p className="px-2 text-[9px] font-bold uppercase tracking-[.15em] text-[#A0AABC]">Workspace</p>
                  <div className="mt-3 space-y-1">
                    {["My Day", "Leads", "Clients", "Projects", "Tasks", "Time & Profit"].map((item, index) => (
                      <div key={item} className={`flex items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-semibold ${index === 0 ? "bg-[#E6F4EF] text-[var(--core-color-accent-hover)]" : "text-[var(--core-color-text-secondary)]"}`}>
                        <span className={`h-1.5 w-1.5 rounded-sm ${index === 0 ? "bg-[var(--core-color-accent)]" : "bg-[#C5CEDA]"}`} />
                        {item}
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 rounded-lg bg-[var(--core-color-canvas)] p-2.5">
                    <p className="text-[9px] font-bold text-[var(--core-color-text-secondary)]">Your organization</p>
                    <p className="mt-1 text-[8px] leading-4 text-[#8A97A9]">People and work in one place</p>
                  </div>
                </aside>
                <div className="min-w-0 p-3 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[.14em] text-[var(--core-color-text-secondary)]">Good morning</p>
                      <h2 className="mt-1 text-base font-bold tracking-[-.03em] sm:text-xl">Know what needs attention.</h2>
                    </div>
                    <span className="rounded-lg border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-2 py-1.5 text-[8px] font-semibold text-[var(--core-color-text-secondary)]">My workspace</span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {[
                      ["Follow-ups", "Client next steps"],
                      ["Projects", "Delivery"],
                      ["Balances", "Payment follow-up"],
                    ].map(([name, detail]) => (
                      <div key={name} className="rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-2.5 sm:p-3">
                        <p className="text-[9px] text-[var(--core-color-text-secondary)]">{name}</p>
                        <p className="mt-1 text-[11px] font-bold sm:text-sm">{detail}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold sm:text-xs">One connected client journey</p>
                      <span className="text-[8px] font-semibold uppercase tracking-[.1em] text-[var(--core-color-text-secondary)]">From enquiry to payment</span>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {[
                        ["01", "Enquiry", "Capture the lead and next follow-up"],
                        ["02", "Quote", "Agree on scope, price and deliverables"],
                        ["03", "Delivery", "Manage work, time and scope changes"],
                        ["04", "Money", "Track costs and recorded payments"],
                      ].map(([number, title, detail], index) => (
                        <div key={number} className="flex items-center gap-2.5">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#E6F4EF] text-[9px] font-bold text-[var(--core-color-accent-hover)]">{number}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold sm:text-[11px]">{title}</p>
                            <p className="mt-0.5 truncate text-[8px] text-[var(--core-color-text-secondary)] sm:text-[9px]">{detail}</p>
                          </div>
                          {index < 3 && <span className="text-[10px] text-[#A2AEC0]">↗</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-[#14161B] px-3 py-2.5 text-[var(--core-color-text-inverse)]">
                    <span className="text-[9px] text-[var(--core-color-text-inverse)]/75">One client record. Connected work.</span>
                    <span className="text-[9px] font-bold">Core</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="relative mt-3 text-center text-[10px] text-[#8F9DB1]">Illustrative interface preview. Product areas shown are subject to the features available in your workspace.</p>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--core-color-border-default)] bg-[var(--core-color-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 sm:px-8 md:grid-cols-4 lg:px-10">
          {[
            ["CUSTOMERS", "Relationships and opportunities"],
            ["AGREEMENTS", "Proposals and quotations"],
            ["DELIVERY", "Projects, tasks and milestones"],
            ["OVERVIEW", "Business and financial records"],
          ].map(([label, description]) => (
            <div key={label} className="border-l-2 border-[var(--core-color-accent)] pl-3">
              <p className="text-[10px] font-bold tracking-[.14em] text-[var(--core-color-accent-hover)]">{label}</p>
              <p className="mt-1.5 text-xs leading-5 text-[var(--core-color-text-secondary)]">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="platform" className="scroll-mt-24 px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">The work behind a healthy client business</p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">From first enquiry<br />to work well delivered.</h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-[var(--core-color-text-secondary)]">
              Keep the original agreement, approved changes, delivery progress, time and costs close together—so you can understand the work and make the next decision with context.
            </p>
          </div>
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {platformAreas.map((area) => (
              <article id={`platform-area-${area.number}`} key={area.number} className="group rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-6 transition duration-200 hover:-translate-y-1 hover:border-[#E6F4EF] hover:shadow-[0_18px_50px_rgba(25,45,85,.08)] sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E6F4EF] text-xs font-bold text-[var(--core-color-accent-hover)]">{area.number}</span>
                  <span className="text-[9px] font-bold tracking-[.15em] text-[#9AA6B7]">{area.eyebrow}</span>
                </div>
                <h3 className="mt-7 text-lg font-semibold tracking-[-.025em]">{area.name}</h3>
                <p className="mt-3 min-h-[5.5rem] text-sm leading-6 text-[var(--core-color-text-secondary)]">{area.description}</p>
                <div className="mt-5 border-t border-[#F0F0EC] pt-4">
                  <p className="text-xs font-semibold leading-5 text-[#14161B]">{area.outcome}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-24 bg-[var(--core-color-canvas)] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">The client-work loop</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.045em] sm:text-5xl">Capture. Agree. Deliver. Get paid.</h2>
            <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)] sm:text-base">Move from a new enquiry to a clear agreement, deliver against the agreed scope, and keep the money trail visible.</p>
          </div>
          <div className="mt-14 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {workflow.map((item, index) => (
              <article key={item.number} className="relative rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[.16em] text-[var(--core-color-accent-hover)]">{item.number}</span>
                  <span className="rounded-full bg-[var(--core-color-surface-muted)] px-2.5 py-1 text-[9px] font-bold tracking-[.1em] text-[#78869A]">{item.label}</span>
                </div>
                <h3 className="mt-8 text-lg font-semibold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">{item.description}</p>
                {index < workflow.length - 1 && <span className="absolute -right-2.5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 place-items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] text-[10px] text-[var(--core-color-accent-hover)] lg:grid">→</span>}
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-[#8995A7]">Use the areas you need. Your organization does not have to follow a fixed sequence.</p>
        </div>
      </section>

      <section id="who-its-for" className="scroll-mt-24 px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Designed for independent client work</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">A clearer way to run<br />your creative business.</h2>
            <p className="mt-6 max-w-md text-sm leading-7 text-[var(--core-color-text-secondary)]">
              For photographers, videographers, designers and other independent creative professionals, Core brings the commercial and delivery side of client work into one daily workspace.
            </p>
            <a href={accountActionHref} className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[var(--core-color-accent-hover)] transition hover:gap-3">{registrationEnabled ? "Build your workspace" : "Sign in to Core"} <span aria-hidden="true">→</span></a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {audiences.map((item, index) => (
              <article id={`audience-${index + 1}`} key={item.title} className="scroll-mt-24 rounded-2xl border border-[var(--core-color-border-default)] p-6 sm:p-7">
                <span className="text-[10px] font-bold tracking-[.16em] text-[var(--core-color-accent-hover)]">0{index + 1}</span>
                <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--core-obsidian-void)] px-5 py-16 text-[var(--core-color-text-inverse)] sm:px-8 lg:px-10 lg:py-20">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#A7E4CC]">A clearer operating picture</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.04em] sm:text-4xl">Less switching between tools.<br />More visibility across the work.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#B8C4D5]">Bring your customer records, agreements, delivery and business tracking into one workspace that can grow with the way you work.</p>
          </div>
          <a href={accountActionHref} className="inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-[var(--core-color-surface)] px-7 py-4 text-sm font-bold text-[var(--core-color-text-primary)] transition hover:-translate-y-0.5 hover:bg-[#E6F4EF]">{registrationEnabled ? "Get started with Core" : "Sign in to Core"} <span aria-hidden="true">↗</span></a>
        </div>
      </section>


      <section id="pricing" className="scroll-mt-24 bg-[var(--core-color-canvas)] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Simple plans. Clear boundaries.</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.045em] sm:text-5xl">Start free.<br />Upgrade when it earns its place.</h2>
            <p className="mt-5 text-sm leading-7 text-[var(--core-color-text-secondary)] sm:text-base">Start with the tools available today. Pro will be introduced only when its paid capabilities, limits and checkout are ready.</p>
          </div>
          <div className="mx-auto mt-12 grid max-w-5xl gap-5 lg:grid-cols-2">
            <article className="flex flex-col rounded-3xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-7 sm:p-9">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--core-color-text-secondary)]">Free</p>
              <h3 className="mt-4 text-3xl font-semibold tracking-tight">A practical workspace, at no subscription cost.</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">Manage clients, proposals, quotations, projects, tasks, time and pricing in your private workspace.</p>
              <p className="mt-7 text-4xl font-semibold tracking-tight">RWF 0</p>
              <p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">Always free</p>
              <ul className="mt-8 flex-1 space-y-3 text-sm text-[var(--core-color-text-primary)]">
                <li>✓ Customer, client and project records</li>
                <li>✓ Proposals, quotations, tasks and milestones</li>
                <li>✓ Pricing, time and project-cost tools</li>
                <li>✓ Personal workspace with export and restore</li>
              </ul>
              <a href={accountActionHref} className="core-cta-button mt-9 inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 text-sm font-bold">{registrationEnabled ? "Start for free" : "Sign in to Core"} ↗</a>
            </article>
            <article className="relative flex flex-col rounded-3xl border border-[var(--core-color-accent-hover)] bg-[var(--core-color-surface)] p-7 shadow-[0_20px_70px_rgba(10,35,28,.08)] sm:p-9">
              <span className="absolute right-7 top-7 rounded-full bg-[var(--core-color-accent)]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-[var(--core-color-accent-hover)]">In preparation</span>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">Pro</p>
              <h3 className="mt-4 text-3xl font-semibold tracking-tight">More capacity for the work you do.</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">Pro is being prepared for independent professionals who need more from their daily client-work system. Its included capabilities, limits and price will be shown clearly before subscriptions open.</p>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[var(--core-color-canvas)] p-4">
                  <p className="text-xs text-[var(--core-color-text-secondary)]">Monthly</p>
                  <p className="mt-1 text-lg font-semibold">{billing.proMonthlyPrice || (monthlyEnabled ? "Price at checkout" : "Not yet available")}</p>
                  <p className="mt-1 text-[10px] text-[var(--core-color-text-secondary)]">{monthlyEnabled ? "Billed monthly" : "Awaiting launch approval"}</p>
                </div>
                <div className="rounded-2xl bg-[var(--core-color-canvas)] p-4">
                  <p className="text-xs text-[var(--core-color-text-secondary)]">Annual</p>
                  <p className="mt-1 text-lg font-semibold">{billing.proYearlyPrice || (yearlyEnabled ? "Price at checkout" : "Not yet available")}</p>
                  <p className="mt-1 text-[10px] text-[var(--core-color-text-secondary)]">{yearlyEnabled ? "Billed annually" : "Awaiting launch approval"}</p>
                </div>
              </div>
              <ul className="mt-7 flex-1 space-y-3 text-sm text-[var(--core-color-text-primary)]">
                <li>Plan features and limits will be published before sale</li>
                <li>Monthly and annual billing options are being prepared</li>
                <li>No charge until checkout is officially enabled</li>
              </ul>
              <a href="/account" className="mt-9 inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--core-color-border-strong)] px-6 py-3 text-sm font-bold text-[var(--core-color-text-primary)] transition hover:bg-[var(--core-color-canvas)]">{paidCheckoutEnabled ? "Sign in to choose Pro ↗" : "Explore account options ↗"}</a>
              <p className="mt-3 text-xs leading-5 text-[var(--core-color-text-secondary)]">{paidCheckoutEnabled ? "Checkout availability depends on the selected billing interval." : "Paid checkout is not enabled yet. No payment will be requested until the provider and account are approved."}</p>
            </article>
          </div>
          <div className="mx-auto mt-12 max-w-5xl">
            <div className="mb-5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">As your organization grows</p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">For teams and organizations</h3>
              <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-[var(--core-color-text-secondary)]">Enterprise and Business are future packages, not subscriptions available today. Their scope, administration, seat limits and pricing will be published only when they are implemented and ready.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <article className="rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-base font-semibold">Enterprise</h4>
                  <span className="rounded-full bg-[var(--core-color-surface-muted)] px-3 py-1 text-[10px] font-semibold text-[var(--core-color-text-secondary)]">Planned</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">For large organizations with tailored operating requirements.</p>
                <ul className="mt-4 space-y-2 text-sm text-[var(--core-color-text-primary)]">
                  <li>Shared organizational workspace</li>
                  <li>Team invitations and coordinated work</li>
                  <li>Shared client and project visibility</li>
                </ul>
              </article>
              <article className="rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-base font-semibold">Business</h4>
                  <span className="rounded-full bg-[var(--core-color-surface-muted)] px-3 py-1.5 text-[10px] font-semibold text-[var(--core-color-text-secondary)]">Planned</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">For established businesses that need more coordinated operations.</p>
                <ul className="mt-4 space-y-2 text-sm text-[var(--core-color-text-primary)]">
                  <li>Advanced organization administration</li>
                  <li>More detailed reporting and controls</li>
                  <li>Integration and onboarding options as released</li>
                </ul>
              </article>
            </div>
          </div>
          <p className="mx-auto mt-7 max-w-3xl text-center text-xs leading-6 text-[var(--core-color-text-secondary)]">Core records payments; it does not process payments from your customers. No future package is available to purchase today.</p>
        </div>
      </section>

      <section id="questions" className="scroll-mt-24 px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Good to know</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.045em] sm:text-5xl">A few things<br />you may be asking.</h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[var(--core-color-text-secondary)]">Clear answers about what Core is designed to do today.</p>
          </div>
          <div className="divide-y divide-[#E2E1DC] border-y border-[var(--core-color-border-default)]">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-sm font-semibold text-[#14161B] marker:hidden">
                  {faq.question}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--core-color-surface-muted)] text-base font-normal text-[var(--core-color-accent-hover)] transition group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-2xl pt-4 pr-10 text-sm leading-7 text-[var(--core-color-text-secondary)]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-5 py-16 text-center sm:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">Start with what matters</p>
          <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">Keep good work moving.</h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[var(--core-color-text-secondary)] sm:text-base">{registrationEnabled ? "Create your workspace" : "Sign in to Core"} to bring in the information you need and build a clearer way to move work forward.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={accountActionHref} className="fos-primary-button core-cta-button inline-flex items-center gap-2 rounded-full px-7 py-4 text-sm font-bold">{accountActionLabel} <span aria-hidden="true">↗</span></a>
            <a href="/account" className="inline-flex items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] px-7 py-4 text-sm font-semibold text-[var(--core-color-text-secondary)] transition hover:bg-[var(--core-color-canvas)]">Sign in</a>
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-[11px] leading-5 text-[#8995A7]">
            Core records payment and expense information for visibility. It does not process payments from your customers or replace accounting, tax or legal advice.
          </p>
        </div>
      </section>

      <footer className="bg-[var(--core-color-surface)] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 border-t border-[var(--core-color-border-default)] pt-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo markSize={32} />
            <div>
              <p className="text-xs font-semibold text-[#14161B]">Core</p>
              <p className="mt-1 text-[10px] text-[#8995A7]">Work, connected.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[var(--core-color-text-secondary)]">
            <a href="#platform" className="hover:text-[var(--core-color-text-primary)]">Platform</a>
            <a href="#workflow" className="hover:text-[var(--core-color-text-primary)]">How it works</a>
            <a href="/pricing" className="hover:text-[var(--core-color-text-primary)]">Pricing</a>
            <a href="/resources" className="hover:text-[var(--core-color-text-primary)]">Resources</a>
            <a href="/account" className="hover:text-[var(--core-color-text-primary)]">Sign in</a>
            <a href={accountActionHref} className="hover:text-[var(--core-color-text-primary)]">{registrationEnabled ? "Create account" : "Sign in"}</a>
          </div>
          <p className="text-[10px] text-[#9AA5B5]">© {new Date().getFullYear()} Core. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
