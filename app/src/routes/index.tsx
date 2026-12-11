import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CURRENCIES, type Currency } from "@/lib/currencies";
import { calculatePricing } from "@/lib/project-economics";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "canonical", href: "https://core.crt.rw/" }],
    meta: [
      { title: "Core — Your client work, under control" },
      {
        name: "description",
        content:
          "A daily workspace for independent creative professionals to keep client projects, delivery commitments, scope changes and outstanding payments under control.",
      },
    ],
  }),
  component: Index,
});

const tools = [
  {
    number: "01",
    title: "Pricing calculator",
    description:
      "Work out your hourly floor and a project estimate from your income target, costs, available hours and contingency.",
  },
  {
    number: "02",
    title: "Client directory",
    description:
      "Keep client names, companies and contact details together. Reuse those records when you set up projects.",
  },
  {
    number: "03",
    title: "Project tracker",
    description:
      "Record project value, deadlines, delivery status and payments received. See what is still outstanding.",
  },
  {
    number: "04",
    title: "Proposal builder",
    description:
      "Set out the scope, deliverables, timeline, investment and terms, then download a shareable proposal.",
  },
  {
    number: "05",
    title: "Tasks & deadlines",
    description:
      "Turn project work into a clear queue. Link tasks to projects, set due dates and see what is overdue.",
  },
  {
    number: "06",
    title: "Invoice documents",
    description:
      "Create a print-ready invoice from a project, showing the agreed value, payments recorded and remaining balance.",
  },
  {
    number: "07",
    title: "Expense tracker",
    description:
      "Record business costs and review them alongside project value and money collected.",
  },
];

function Index() {
  const [currency, setCurrency] = useState<Currency>("USD");
  const [inputs, setInputs] = useState({ income: "", overhead: "", hours: "", projectHours: "" });
  const pricing = useMemo(() => calculatePricing({
    monthlyIncomeTarget: inputs.income,
    monthlyOverhead: inputs.overhead,
    billableHours: inputs.hours,
    projectHours: inputs.projectHours,
    contingencyPercent: 15,
    targetMarginPercent: 20,
  }), [inputs]);
  const readyToEstimate = Number(inputs.income) > 0 && Number(inputs.hours) > 0 && Number(inputs.projectHours) > 0;
  const formatMoney = (value: number) => new Intl.NumberFormat(undefined, {
    style: "currency", currency, maximumFractionDigits: ["RWF", "UGX", "TZS"].includes(currency) ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);
  const fieldClass = "fos-field mt-2";
  return (
    <main className="min-h-dvh overflow-hidden bg-[#F4F7FB] text-[#1B2A41]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
        <a href="/" className="rounded-xl transition-opacity hover:opacity-80" aria-label="Core home">
          <BrandLogo markSize={40} />
        </a>
        <nav
          className="hidden items-center gap-8 text-sm font-medium text-[#62738B] md:flex"
          aria-label="Main navigation"
        >
          <a href="#workflow" className="transition hover:text-[#1B2A41]">
            How it works
          </a>
          <a href="#features" className="transition hover:text-[#1B2A41]">
            Features
          </a>
          <a href="/resources" className="transition hover:text-[#1B2A41]">
            Free guides
          </a>
        </nav>
        <div className="flex items-center gap-4">
          <a
            href="/account?mode=register"
            className="fos-primary-button rounded-full px-5 text-sm"
          >
            Try it free <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.08fr_.92fr] lg:px-10 lg:pb-32 lg:pt-24">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#4968E8]/20 bg-[#EEF1FF] px-3.5 py-2 text-xs font-bold uppercase tracking-[.16em] text-[#4968E8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4968E8]" /> Built for independent work
          </div>
          <h1 className="fos-type-display max-w-3xl">
            Know what needs attention.
            <br />
            <span className="text-[#4968E8]">Move your business forward.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-[#62738B] sm:text-lg">
            One connected workspace for your client work: keep projects moving, stay ahead of deadlines and scope changes, and see what money is still outstanding.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="/account?mode=register"
              className="fos-primary-button rounded-full px-7 py-4 text-sm font-bold"
            >
              Start for free <span aria-hidden="true">↗</span>
            </a>
            <a
              href="/resources"
              className="px-2 py-4 text-sm font-medium text-[#62738B] transition hover:text-[#1B2A41]"
            >
              Explore the workflow
            </a>
          </div>
          <p className="mt-6 text-xs leading-6 text-[#62738B]">
            Create your free account, verify your email and start using your private workspace. Your records sync across devices.
          </p>
        </div>

        <div className="relative">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-[#4968E8]/[.07] blur-2xl" aria-hidden="true" />
          <div className="relative rounded-[1.75rem] border border-[#DCE4EF] bg-white p-6 shadow-[0_24px_80px_rgba(35,55,95,.10)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#4968E8]">START HERE / FREE TOOL</p>
              <span className="rounded-full border border-[#DCE4EF] px-3 py-1.5 text-xs text-[#62738B]">Free account · Email verified</span>
            </div>
            <h2 className="mt-5 text-2xl font-semibold leading-tight tracking-[-.03em] sm:text-3xl">Know your floor before you send the quote.</h2>
            <p className="mt-3 text-sm leading-6 text-[#62738B]">Enter four numbers. Get a planning estimate based on your income target, overhead and available billable time.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <label className="col-span-2 text-xs text-[#62738B] sm:col-span-1">Currency
                <select className={fieldClass} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                  {CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
                </select>
              </label>
              <label className="text-xs text-[#62738B]">Monthly income target
                <input className={fieldClass} type="number" min="0" inputMode="decimal" placeholder="e.g. 3,000" value={inputs.income} onChange={(e) => setInputs(v => ({...v, income:e.target.value}))} />
              </label>
              <label className="text-xs text-[#62738B]">Monthly business overhead
                <input className={fieldClass} type="number" min="0" inputMode="decimal" placeholder="e.g. 500" value={inputs.overhead} onChange={(e) => setInputs(v => ({...v, overhead:e.target.value}))} />
              </label>
              <label className="text-xs text-[#62738B]">Billable hours / month
                <input className={fieldClass} type="number" min="0" inputMode="decimal" placeholder="e.g. 80" value={inputs.hours} onChange={(e) => setInputs(v => ({...v, hours:e.target.value}))} />
              </label>
              <label className="text-xs text-[#62738B]">Hours for this project
                <input className={fieldClass} type="number" min="0" inputMode="decimal" placeholder="e.g. 20" value={inputs.projectHours} onChange={(e) => setInputs(v => ({...v, projectHours:e.target.value}))} />
              </label>
            </div>
            <div className="mt-5 rounded-xl border border-[#DCE4EF] bg-[#F7F9FC] p-4 sm:p-5" aria-live="polite">
              {readyToEstimate ? <>
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs uppercase tracking-[.14em] text-[#62738B]">Hourly cost floor</p><p className="mt-2 text-xl font-semibold text-[#1B2A41] sm:text-2xl">{formatMoney(pricing.loadedHourlyCost)}<span className="text-xs font-normal text-[#62738B]"> / hr</span></p></div>
                  <div><p className="text-xs uppercase tracking-[.14em] text-[#62738B]">Suggested project quote</p><p className="mt-2 text-xl font-semibold text-[#4968E8] sm:text-2xl">{formatMoney(pricing.suggestedQuote)}</p></div>
                </div>
                <p className="mt-4 border-t border-[#DCE4EF] pt-3 text-xs leading-5 text-[#62738B]">Planning estimate includes 15% contingency and a 20% target gross margin. Adjust assumptions in the full workspace. This is not a market-rate guarantee or accounting advice.</p>
              </> : <p className="text-sm leading-6 text-[#62738B]">Your estimate will appear here. Start with your monthly income target, billable hours and project effort.</p>}
            </div>
            <a href="/account?mode=register" className="fos-primary-button mt-5 flex min-h-12 w-full justify-center rounded-full px-5 py-3 text-sm font-bold">Open the full project workspace <span className="ml-2" aria-hidden="true">↗</span></a>
            <p className="mt-3 text-center text-xs text-[#62738B]">Your entries here are only used to calculate this estimate.</p>
          </div>
        </div>
      </section>

      <section id="workflow" className="border-y border-[#DCE4EF] bg-[#EDF2F8] px-6 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl lg:px-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#4968E8]">
              The workspace
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">
              The essentials, connected in one place.
            </h2>
            <p className="mt-5 text-sm leading-7 text-[#62738B]">
              Use only what you need today. Add more structure as your freelance business grows.
            </p>
          </div>
          <div
            id="features"
            className="mt-12 grid scroll-mt-8 gap-px overflow-hidden rounded-2xl border border-[#DCE4EF] bg-[#DCE4EF] sm:grid-cols-2 lg:grid-cols-3"
          >
            {tools.map((tool) => (
              <article key={tool.number} className="bg-white p-6 sm:p-7">
                <span className="text-xs font-semibold tracking-[.16em] text-[#4968E8]">
                  {tool.number}
                </span>
                <h3 className="mt-8 text-lg font-semibold">{tool.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#62738B]">{tool.description}</p>
              </article>
            ))}
            <a
              href="/account?mode=register"
              className="flex min-h-44 flex-col justify-between rounded-none bg-[#4968E8] p-6 text-[#FFFFFF] transition hover:bg-[#3F5EDB] sm:p-7"
            >
              <span className="text-xs font-bold uppercase tracking-[.16em] text-white">
                Put it to work
              </span>
              <span>
                <span className="block text-xl font-semibold">Open your workspace</span>
                <span className="mt-2 block text-sm text-white">
                  Start with your own numbers and records. <span aria-hidden="true">↗</span>
                </span>
              </span>
            </a>
          </div>
        </div>
      </section>

      <section id="trust" className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#4968E8]">
            Simple, transparent and in your control
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">
            Start without handing over your data.
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Your own private workspace",
              body: "Create an account, sign in securely and keep your clients, projects and business records together across devices.",
            },
            {
              title: "Your account, your records",
              body: "Your workspace is stored against your account and stays available when you sign in on another device. Export a backup whenever you need one.",
            },
            {
              title: "Start without a subscription",
              body: "Create an account and begin organizing your client work without a paid subscription.",
            },
          ].map((item) => (
            <article key={item.title} className="border-t border-[#DCE4EF] pt-5">
              <h3 className="text-base font-semibold">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#62738B]">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="details"
        className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[.8fr_1.2fr] lg:px-10 lg:py-24"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#4968E8]">
            Designed around your work
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">
            Your workflow.
            <br />
            Your information.
          </h2>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {[
            [
              "01",
              "Start with your own account",
              "Create a secure account and keep your business records in a private workspace.",
            ],
            [
              "02",
              "Keep work connected",
              "Organize client details, project scope, proposals, time and business costs.",
            ],
            [
              "03",
              "Stay in control",
              "Your changes sync to your private account workspace. Export a backup whenever you need a portable copy.",
            ],
          ].map(([number, title, body]) => (
            <article key={number} className="border-t border-[#DCE4EF] pt-5">
              <span className="text-xs font-semibold text-[#4968E8]">{number}</span>
              <h3 className="mt-5 text-base font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#62738B]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-[#DCE4EF] px-6 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#4968E8]">
          Try the workspace
        </p>
        <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-semibold tracking-[-.04em] sm:text-5xl">
          Put your next project in order.
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#62738B]">
          Create your free account, verify your email and open your private workspace. Your client, project and business records stay connected to your sign-in.
        </p>
        <a
          href="/account?mode=register"
          className="mt-8 inline-flex fos-primary-button rounded-full px-7 py-4 text-sm font-bold"
        >
          Try Core free{" "}
          <span className="ml-2" aria-hidden="true">
            ↗
          </span>
        </a>
      </section>

      <footer className="border-t border-[#DCE4EF] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 text-xs text-[#62738B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><BrandLogo markSize={30} /><span>© {new Date().getFullYear()} Core</span></div>
          <div className="flex gap-5">
            <a href="/resources" className="transition hover:text-[#1B2A41]">
              Guides
            </a>
            <a href="/account" className="transition hover:text-[#1B2A41]">
              Free workspace
            </a>
            <a href="/account" className="transition hover:text-[#1B2A41]">
              Account
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
