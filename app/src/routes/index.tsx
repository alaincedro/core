import { createFileRoute } from "@tanstack/react-router";
import { usePublicSystemStatus } from "@/hooks/use-public-system-status";
import { BrandLogo } from "@/components/brand-logo";
import { PricingPlans } from "@/components/pricing-plans";
import { MarketingFooter } from "@/components/marketing-footer";
import { MarketingHeader } from "@/components/marketing-header";
import { CustomDomainPageView } from "@/components/public-page";

export const Route = createFileRoute("/")({
  loader: ({ context }) => ({ customDomainPage: context.customDomainPage }),
  head: ({ loaderData }) => {
    const customPage = loaderData?.customDomainPage;
    if (customPage?.kind === "page") return {
      links: [{ rel: "canonical", href: customPage.canonicalUrl }],
      meta: [
        { title: customPage.page.seoTitle || customPage.page.name },
        { name: "description", content: customPage.page.seoDescription || customPage.page.name },
        { property: "og:title", content: customPage.page.seoTitle || customPage.page.name },
        { property: "og:description", content: customPage.page.seoDescription || customPage.page.name },
        { property: "og:type", content: "website" },
      ],
    };
    if (customPage?.kind === "store") return {
      links: [{ rel: "canonical", href: customPage.canonicalUrl }],
      meta: [{ title: customPage.name }, { property: "og:title", content: customPage.name }, { property: "og:type", content: "website" }],
    };
    if (customPage?.kind === "pending" || customPage?.kind === "unavailable") return {
      meta: [{ title: customPage.kind === "pending" ? "Connecting your domain" : "Page unavailable" }],
    };
    return {
      links: [{ rel: "canonical", href: "https://core.crt.rw/" }],
      meta: [
        { title: "Core — Everything runs from the Core." },
        { name: "description", content: "The unified revenue and operations workspace for client relationships, proposals, projects, delivery and daily business visibility." },
        { property: "og:title", content: "Core — Everything runs from the Core." },
        { property: "og:description", content: "Everything runs from the Core. Connect the work, revenue and operations that keep your business moving." },
        { property: "og:type", content: "website" },
      ],
    };
  },
  component: Index,
});

const platformAreas = [
  { number: "01", name: "Enquiries and follow-ups", eyebrow: "CAPTURE", description: "Keep prospective clients, enquiries, opportunity details and the next follow-up together.", outcome: "Know who to contact and what should happen next." },
  { number: "02", name: "Clients and relationships", eyebrow: "CONNECT", description: "Keep client details and the history of work, conversations and decisions in one place.", outcome: "Carry context from one engagement to the next." },
  { number: "03", name: "Quotes and proposals", eyebrow: "AGREE", description: "Prepare itemized quotations and proposals with clear deliverables, scope and pricing.", outcome: "Make the agreement clear before work begins." },
  { number: "04", name: "Projects and delivery", eyebrow: "DELIVER", description: "Organize milestones, tasks, timelines, priorities and approved scope changes.", outcome: "Keep delivery aligned with what was agreed." },
  { number: "05", name: "Time, costs and money", eyebrow: "UNDERSTAND", description: "Track time, project costs, expenses and manually recorded payments.", outcome: "See the business context behind each project." },
  { number: "06", name: "My Day", eyebrow: "MOVE FORWARD", description: "Bring overdue work, upcoming deadlines, follow-ups and outstanding balances into one daily view.", outcome: "Start with the next useful action, not another dashboard." },
];

const workflow = [
  { number: "01", title: "Capture the enquiry", description: "Record the prospect, understand the opportunity and set a clear next follow-up.", label: "CAPTURE" },
  { number: "02", title: "Agree on the work", description: "Prepare a quote or proposal with clear deliverables, scope, price and expectations.", label: "AGREE" },
  { number: "03", title: "Deliver with control", description: "Coordinate tasks, milestones, time, costs and approved changes against the agreement.", label: "DELIVER" },
  { number: "04", title: "Keep the money visible", description: "Review project value, expenses, recorded payments and balances that need follow-up.", label: "COLLECT" },
];

const audiences = [
  { title: "Photographers and videographers", description: "Manage enquiries, quotes, shoot plans, delivery milestones, revisions and project finances." },
  { title: "Designers and creative freelancers", description: "Keep briefs, proposals, scope changes, tasks, time and client follow-ups connected." },
  { title: "Independent creative studios", description: "Bring client work, delivery responsibilities and business records into one shared operating view." },
  { title: "Project-based service teams", description: "Use the same connected workflow for client relationships, agreements and delivery." },
];

const faqs = [
  {
    question: "Who is Core designed for first?",
    answer:
      "Core is designed first for independent creative service professionals who manage direct client work, with a flexible foundation that can support broader service teams over time.",
  },
  {
    question: "What can I manage in Core?",
    answer:
      "Core brings customer records, proposals and quotations, projects, tasks, team workspaces and business financial records into one connected environment.",
  },
  {
    question: "Can I start on my own?",
    answer:
      "Yes. Start with a private workspace. Shared organization workspaces are available for teams that need to work together.",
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

function AreaGlyph({ number }: { number: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" {...common}>
      {number === "01" && <><path d="M4 5h16v14H4z" /><path d="M4 12h4l2 3h4l2-3h4" /></>}
      {number === "02" && <><circle cx="9" cy="8" r="3" /><path d="M3.5 20c.4-3.1 2.2-4.8 5.5-4.8s5.1 1.7 5.5 4.8" /><path d="M16 5.5a3 3 0 0 1 0 5.8M17 15.5c2.1.5 3.3 2 3.5 4.5" /></>}
      {number === "03" && <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></>}
      {number === "04" && <><path d="M3 7.5h7l2 2H21v9H3z" /><path d="m8 14 2.2 2.2L16 10.5" /></>}
      {number === "05" && <><circle cx="12" cy="12" r="9" /><path d="M15 8.5c-.7-.8-1.7-1.2-3-1.2-1.5 0-2.5.7-2.5 1.8 0 3 5.5 1.3 5.5 4.5 0 1.2-1.1 2.2-3 2.2-1.3 0-2.5-.5-3.2-1.4M12 5.5v13" /></>}
      {number === "06" && <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01" /></>}
    </svg>
  );
}

function Index() {
  const { customDomainPage } = Route.useLoaderData();
  if (customDomainPage) return <CustomDomainPageView result={customDomainPage} />;
  return <MarketingHome />;
}

function MarketingHome() {
  const { registrationEnabled, accountHref, status } = usePublicSystemStatus();
  const accountActionHref = accountHref;
  const accountActionLabel = registrationEnabled ? "Create your workspace" : "Sign in to Core";
  return (
    <main className="min-h-dvh overflow-hidden bg-[var(--core-color-surface)] text-[var(--core-color-text-primary)]">
      <MarketingHeader activePath="/" />

      <section className="relative isolate overflow-hidden bg-[#071C17] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-40 -top-48 h-[32rem] w-[32rem] rounded-full bg-[#0D7654]/30 blur-3xl" />
          <div className="absolute -bottom-64 left-[18%] h-[34rem] w-[34rem] rounded-full bg-[#0A4938]/50 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-20 pt-20 sm:px-8 sm:pb-24 sm:pt-28 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:px-10 lg:pb-28 lg:pt-32">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.04] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.2em] text-white/70"><span className="h-1.5 w-1.5 rounded-full bg-[#53D6A4]" /> A connected workspace for work</p>
            <h1 className="mt-8 text-5xl font-semibold leading-[1.02] tracking-[-.065em] sm:text-6xl lg:text-[5.35rem]">Bring the moving parts of work <span className="text-[#6BE0B2]">together.</span></h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/70 sm:text-lg">CORE connects people, customers, projects and everyday operations—so everyone can understand what is happening, who owns what and what comes next.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href={accountActionHref} className="inline-flex items-center gap-2 rounded-full bg-[#69DDB0] px-7 py-4 text-sm font-bold text-[#06251B] shadow-[0_10px_36px_rgba(66,210,157,.18)] transition hover:-translate-y-0.5 hover:bg-[#8AE9C4]">{accountActionLabel} <span aria-hidden="true">↗</span></a>
              <a href="#platform" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/10">Explore CORE <span aria-hidden="true">↓</span></a>
            </div>
            <p className="mt-6 text-xs text-white/45">For individuals, growing teams and organizations.</p>
          </div>
          <div className="relative mx-auto w-full max-w-[620px]">
            <div className="absolute -inset-5 rounded-[2rem] bg-[#36B98A]/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.5rem] border border-white/15 bg-[#F7F9F7] text-[#17221C] shadow-[0_36px_110px_rgba(0,0,0,.38)] sm:rounded-[1.8rem]">
              <div className="flex items-center justify-between border-b border-[#E4EAE5] bg-white px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3"><BrandLogo compact markSize={30} /><div><p className="text-xs font-semibold">Your workspace</p><p className="mt-0.5 text-[10px] text-[#748078]">A connected view of the work</p></div></div>
                <span className="rounded-full border border-[#DCE8E0] bg-[#F4FAF6] px-3 py-1.5 text-[10px] font-semibold text-[#14734F]">Overview</span>
              </div>
              <div className="grid grid-cols-[116px_1fr] sm:grid-cols-[148px_1fr]">
                <aside className="border-r border-[#E4EAE5] bg-[#F0F4F0] p-3 sm:p-4"><p className="mb-3 px-2 text-[8px] font-bold uppercase tracking-[.16em] text-[#87928A]">Workspace</p>
                  {["My Day","Customers","Projects","Tasks","Organization","Reports"].map((item,index)=><div key={item} className={\`mb-1 flex items-center gap-2 rounded-lg px-2 py-2.5 text-[9px] sm:text-[10px] \${index===0?"bg-white font-semibold text-[#176B4C] shadow-sm":"text-[#647169]"}\`}><span className={\`h-1.5 w-1.5 rounded-full \${index===0?"bg-[#159765]":"bg-[#A9B4AC]"}\`} />{item}</div>)}
                </aside>
                <div className="min-w-0 p-4 sm:p-6">
                  <div className="flex items-start justify-between gap-2"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#89948C]">Your work, today</p><h2 className="mt-2 text-lg font-semibold tracking-[-.04em] sm:text-2xl">See the whole picture.</h2></div><span className="rounded-lg bg-[#E8F4ED] px-2 py-1 text-[8px] font-semibold text-[#16724F]">My Day</span></div>
                  <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">{[["Client work","Connected"],["Team activity","Visible"],["Next steps","Clear"]].map(([label,value])=><div key={label} className="rounded-xl border border-[#E4EAE5] bg-white p-3"><p className="text-[8px] text-[#829087] sm:text-[9px]">{label}</p><p className="mt-2 text-xs font-semibold text-[#25332A] sm:text-sm">{value}</p></div>)}</div>
                  <div className="mt-3 rounded-xl border border-[#E4EAE5] bg-white p-3 sm:p-4"><div className="flex items-center justify-between"><p className="text-[10px] font-semibold sm:text-xs">Work moving forward</p><span className="text-[8px] text-[#87928A]">Connected workflow</span></div>
                    <div className="mt-4 space-y-3">{[["Customer enquiry","Client context captured"],["Proposal","Scope and expectations"],["Project","Tasks and milestones"],["Business records","Time, costs and payments"]].map(([title,detail],index)=><div key={title} className="flex items-center gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E1F4EA] text-[9px] font-bold text-[#16724F]">{index+1}</span><div className="min-w-0 flex-1"><p className="text-[9px] font-semibold text-[#344139] sm:text-[10px]">{title}</p><p className="mt-0.5 text-[8px] text-[#89948C] sm:text-[9px]">{detail}</p></div><span className="h-px w-5 bg-[#DDE8E0] sm:w-8" /></div>)}</div>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-[#EAF4ED] px-3 py-3"><div><p className="text-[9px] font-semibold text-[#225A40]">One place for the next step</p><p className="mt-0.5 text-[8px] text-[#688071]">People · Work · Context</p></div><span className="grid h-7 w-7 place-items-center rounded-full bg-white text-sm text-[#16724F]">↗</span></div>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-[10px] text-white/45">Illustrative product view. Available features depend on workspace access and plan.</p>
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
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">From first conversation<br />to work well delivered.</h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-[var(--core-color-text-secondary)]">
              Keep the original agreement, approved changes, delivery progress, time and costs close together—so you can understand the work and make the next decision with context.
            </p>
          </div>
          <div className="mt-12 grid gap-0 border-t border-[var(--core-color-border-default)] sm:grid-cols-2 lg:grid-cols-3">
            {platformAreas.map((area) => (
              <article id={`platform-area-${area.number}`} key={area.number} className="group border-b border-[var(--core-color-border-default)] bg-transparent p-6 transition-colors hover:bg-[var(--core-color-canvas)] sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--core-color-surface-muted)] text-[var(--core-color-text-primary)]"><AreaGlyph number={area.number} /></span>
                  <span className="text-[9px] font-bold tracking-[.15em] text-[var(--core-color-text-secondary)]">{area.eyebrow}</span>
                </div>
                <h3 className="mt-7 text-lg font-semibold tracking-[-.025em]">{area.name}</h3>
                <p className="mt-3 min-h-[5.5rem] text-sm leading-6 text-[var(--core-color-text-secondary)]">{area.description}</p>
                <div className="mt-5 border-t border-[#F0F0EC] pt-4">
                  <p className="text-xs font-semibold leading-5 text-[#090A0C]">{area.outcome}</p>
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
          <div className="mt-14 grid gap-0 border-y border-[var(--core-color-border-default)] md:grid-cols-2 lg:grid-cols-4">
            {workflow.map((item, index) => (
              <article key={item.number} className="relative border-r border-[var(--core-color-border-default)] p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[.16em] text-[var(--core-color-accent-hover)]">{item.number}</span>
                  <span className="rounded-full bg-[var(--core-color-surface-muted)] px-2.5 py-1 text-[9px] font-bold tracking-[.1em] text-[var(--core-color-text-secondary)]">{item.label}</span>
                </div>
                <h3 className="mt-8 text-lg font-semibold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">{item.description}</p>
                {index < workflow.length - 1 && <span className="absolute -right-2.5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 place-items-center rounded-full border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] text-[10px] text-[var(--core-color-accent-hover)] lg:grid">→</span>}
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-[var(--core-color-text-secondary)]">Use the areas you need. Your organization does not have to follow a fixed sequence.</p>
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
              <article id={`audience-${index + 1}`} key={item.title} className="scroll-mt-24 border-t border-[var(--core-color-border-default)] p-6 sm:p-7">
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
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#059669]">A clearer operating picture</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.04em] sm:text-4xl">Less switching between tools.<br />More visibility across the work.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/70">Bring your customer records, agreements, delivery and business tracking into one workspace that can grow with the way you work.</p>
          </div>
          <a href={accountActionHref} className="inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-[var(--core-color-surface)] px-7 py-4 text-sm font-bold text-[var(--core-color-text-primary)] transition hover:-translate-y-0.5 hover:bg-[#F0F0EC]">{registrationEnabled ? "Get started with Core" : "Sign in to Core"} <span aria-hidden="true">↗</span></a>
        </div>
      </section>


      <PricingPlans accountHref={accountActionHref} registrationEnabled={registrationEnabled} sectionId="pricing" compact monthlyPlanEnabled={Boolean(status.monthlyPlanEnabled)} yearlyPlanEnabled={Boolean(status.yearlyPlanEnabled)} proMonthlyPrice={status.proMonthlyPrice} proYearlyPrice={status.proYearlyPrice} />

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
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-sm font-semibold text-[#090A0C] marker:hidden">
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
          <p className="mx-auto mt-6 max-w-2xl text-[11px] leading-5 text-[#62635F]">
            Core records payment and expense information for visibility. It does not process payments from your customers or replace accounting, tax or legal advice.
          </p>
        </div>
      </section>

      <MarketingFooter />    </main>
  );
}
