import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "canonical", href: "https://core.crt.rw/" }],
    meta: [
      { title: "Core — One workspace for work that moves business forward" },
      {
        name: "description",
        content:
          "Core connects clients, proposals, projects, tasks, teams and financial tracking in one flexible workspace for businesses and organizations.",
      },
    ],
  }),
  component: Index,
});

const capabilities = [
  {
    number: "01",
    title: "Client relationships",
    description:
      "Keep client and prospect records together with contact details, ownership, pipeline context and a shared history of activity.",
    detail: "CRM · Profiles · Activity history",
  },
  {
    number: "02",
    title: "Proposals and quotations",
    description:
      "Prepare clear proposals and itemized quotations, share secure review links, and keep client decisions connected to the work.",
    detail: "Documents · Pricing · Client review",
  },
  {
    number: "03",
    title: "Projects and delivery",
    description:
      "Turn approved work into projects with budgets, milestones, priorities, dependencies, timelines and scope changes.",
    detail: "Projects · Milestones · Time tracking",
  },
  {
    number: "04",
    title: "Tasks and accountability",
    description:
      "Give work an owner, a due date and a clear next step. Keep daily priorities and follow-ups visible across the team.",
    detail: "My Day · Assignments · Notifications",
  },
  {
    number: "05",
    title: "Financial visibility",
    description:
      "Track project value, recorded payments and expenses. Review project economics and export your records when needed.",
    detail: "Budgets · Payments recorded · Expenses",
  },
  {
    number: "06",
    title: "Teams and organizations",
    description:
      "Work in a private personal space or a shared organization workspace with invitations, memberships and roles.",
    detail: "Workspaces · Memberships · Roles",
  },
];

const steps = [
  {
    number: "01",
    title: "Bring the work together",
    description:
      "Create a client record, keep the relationship history close and make the next opportunity visible.",
  },
  {
    number: "02",
    title: "Agree on what comes next",
    description:
      "Build a proposal or quotation, share it with your client and record their response.",
  },
  {
    number: "03",
    title: "Deliver with clarity",
    description:
      "Move approved work into a project, organize tasks and milestones, and give every responsibility an owner.",
  },
  {
    number: "04",
    title: "See the business clearly",
    description:
      "Keep project costs, expenses and recorded payments in view, then use the information to make better decisions.",
  },
];

function Index() {
  return (
    <main className="min-h-dvh overflow-hidden bg-[#F7F9FC] text-[#17243A]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <a href="/" className="rounded-xl transition-opacity hover:opacity-80" aria-label="Core public home">
          <BrandLogo markSize={40} />
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-[#64748B] md:flex" aria-label="Main navigation">
          <a href="#platform" className="transition hover:text-[#17243A]">Platform</a>
          <a href="#workflow" className="transition hover:text-[#17243A]">How it works</a>
          <a href="#teams" className="transition hover:text-[#17243A]">Who it is for</a>
        </nav>
        <div className="flex items-center gap-3 sm:gap-5">
          <a href="/account" className="hidden text-sm font-semibold text-[#52627A] transition hover:text-[#17243A] sm:inline-flex">Sign in</a>
          <a href="/account?mode=register" className="fos-primary-button rounded-full px-5 py-3 text-sm font-bold">
            Get started <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-14 sm:px-8 lg:grid-cols-[1.04fr_.96fr] lg:px-10 lg:pb-32 lg:pt-24">
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#4968E8]/20 bg-[#EEF1FF] px-3.5 py-2 text-xs font-bold uppercase tracking-[.15em] text-[#4968E8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4968E8]" />
            One workspace. Connected work.
          </div>
          <h1 className="fos-type-display max-w-3xl">
            Bring your work together.
            <br />
            <span className="text-[#4968E8]">Move forward with clarity.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-[#64748B] sm:text-lg">
            Core brings clients, proposals, projects, tasks, teams and financial tracking into one connected workspace. See what is happening, what needs attention and what comes next.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a href="/account?mode=register" className="fos-primary-button rounded-full px-7 py-4 text-sm font-bold">
              Create your free account <span aria-hidden="true">↗</span>
            </a>
            <a href="#platform" className="rounded-full px-3 py-4 text-sm font-semibold text-[#64748B] transition hover:text-[#17243A]">
              Explore the platform
            </a>
          </div>
          <p className="mt-6 max-w-lg text-xs leading-6 text-[#718096]">
            Start with a private workspace. Add your team and organize more of your operation as you grow.
          </p>
        </div>

        <div className="relative">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-[#4968E8]/[.08] blur-2xl" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[1.8rem] border border-[#DCE4EF] bg-white p-5 shadow-[0_28px_90px_rgba(35,55,95,.12)] sm:p-7">
            <div className="flex items-center justify-between border-b border-[#E8EDF4] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-[#4968E8]">The Core workspace</p>
                <p className="mt-1 text-sm font-semibold text-[#17243A]">A connected view of your operation</p>
              </div>
              <span className="rounded-full bg-[#EDF7F2] px-3 py-1.5 text-[11px] font-semibold text-[#287653]">Your workspace</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F4F7FB] p-4">
                <p className="text-xs text-[#718096]">Client relationships</p>
                <p className="mt-2 text-lg font-semibold text-[#17243A]">Connected</p>
                <p className="mt-1 text-xs text-[#718096]">Profiles and activity</p>
              </div>
              <div className="rounded-2xl bg-[#F4F7FB] p-4">
                <p className="text-xs text-[#718096]">Projects and delivery</p>
                <p className="mt-2 text-lg font-semibold text-[#17243A]">In view</p>
                <p className="mt-1 text-xs text-[#718096]">Tasks and milestones</p>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-[#E1E8F1] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#17243A]">From first contact to completed work</p>
                <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#8A97A9]">Workflow</span>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  ["01", "Client", "Relationship and opportunity"],
                  ["02", "Proposal", "Scope, price and client response"],
                  ["03", "Project", "Plan, milestones and delivery"],
                  ["04", "Business view", "Expenses and recorded payments"],
                ].map(([number, title, description], index) => (
                  <div key={number} className="flex items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EEF1FF] text-xs font-bold text-[#4968E8]">{number}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#25344B]">{title}</p>
                      <p className="mt-0.5 text-xs text-[#718096]">{description}</p>
                    </div>
                    {index < 3 && <span className="text-[#A3AEC0]" aria-hidden="true">↗</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-[#17243A] px-4 py-3 text-white">
              <span className="text-xs font-medium text-white/75">One place to see what comes next</span>
              <span className="text-xs font-bold">Core <span aria-hidden="true">↗</span></span>
            </div>
          </div>
        </div>
      </section>

      <section id="platform" className="scroll-mt-8 border-y border-[#E1E8F1] bg-white px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#4968E8]">The platform</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">The parts of work should work together.</h2>
            <p className="mt-5 text-sm leading-7 text-[#64748B] sm:text-base">
              Stop scattering essential information across disconnected tools. Core connects the records and everyday workflows that help a team move from an idea to delivered work.
            </p>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[#E1E8F1] bg-[#E1E8F1] sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((item) => (
              <article key={item.number} className="bg-white p-6 sm:p-8">
                <span className="text-xs font-bold tracking-[.16em] text-[#4968E8]">{item.number}</span>
                <h3 className="mt-7 text-lg font-semibold tracking-[-.02em]">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#64748B]">{item.description}</p>
                <p className="mt-5 border-t border-[#EDF1F6] pt-4 text-[11px] font-semibold uppercase tracking-[.08em] text-[#8A97A9]">{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-8 bg-[#F0F4FA] px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#4968E8]">How it works</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">One clear path through the work.</h2>
            <p className="mt-5 text-sm leading-7 text-[#64748B] sm:text-base">
              Keep the important context attached as work moves between people, decisions and delivery.
            </p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <article key={step.number} className="border-t border-[#CCD7E5] pt-5">
                <span className="text-xs font-bold tracking-[.16em] text-[#4968E8]">{step.number}</span>
                <h3 className="mt-6 text-lg font-semibold">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#64748B]">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="teams" className="scroll-mt-8 mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:px-10 lg:py-24">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#4968E8]">Made to adapt</p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-.04em] sm:text-5xl">For the way your organization works.</h2>
        </div>
        <div>
          <p className="text-base leading-8 text-[#64748B]">
            Core is being built as a flexible B2B workspace for businesses, teams, projects and organizations. Start with the workflows you need now, then bring more of your operation into one place. It is not locked to one industry or one type of project.
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <div className="border-t border-[#DCE4EF] pt-4">
              <h3 className="text-sm font-semibold">For independent operators</h3>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">Keep clients, commitments, tasks and business records organized in your own workspace.</p>
            </div>
            <div className="border-t border-[#DCE4EF] pt-4">
              <h3 className="text-sm font-semibold">For growing teams</h3>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">Coordinate responsibilities, share an organization workspace and keep delivery visible.</p>
            </div>
            <div className="border-t border-[#DCE4EF] pt-4">
              <h3 className="text-sm font-semibold">For project-based work</h3>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">Connect the client agreement, project plan, tasks and financial tracking.</p>
            </div>
            <div className="border-t border-[#DCE4EF] pt-4">
              <h3 className="text-sm font-semibold">For organizations</h3>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">Bring teams and operational records into a structured, shared environment.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#DCE4EF] bg-white px-5 py-20 text-center sm:px-8 lg:py-24">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#4968E8]">Start with Core</p>
        <h2 className="mx-auto mt-4 max-w-3xl text-3xl font-semibold tracking-[-.04em] sm:text-5xl">A clearer way to run the work behind your business.</h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#64748B] sm:text-base">
          Create your account, verify your email and open your private workspace. Bring your work together one step at a time.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/account?mode=register" className="fos-primary-button inline-flex rounded-full px-7 py-4 text-sm font-bold">Create your free account <span className="ml-2" aria-hidden="true">↗</span></a>
          <a href="/account" className="inline-flex items-center rounded-full border border-[#DCE4EF] px-7 py-4 text-sm font-semibold text-[#52627A] transition hover:bg-[#F7F9FC]">Sign in</a>
        </div>
        <p className="mx-auto mt-5 max-w-2xl text-xs leading-5 text-[#8A97A9]">
          Core records payments and expenses for business visibility; it does not currently process card payments. Quotation calculations use the tax rate entered by the user and do not certify a tax invoice.
        </p>
      </section>

      <footer className="px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 text-xs text-[#718096] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><BrandLogo markSize={30} /><span>© {new Date().getFullYear()} Core. Work, connected.</span></div>
          <div className="flex gap-5">
            <a href="/resources" className="transition hover:text-[#17243A]">Resources</a>
            <a href="/account" className="transition hover:text-[#17243A]">Sign in</a>
            <a href="/account?mode=register" className="transition hover:text-[#17243A]">Create account</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
