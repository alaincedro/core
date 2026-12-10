import { createFileRoute } from '@tanstack/react-router';
import { BrandLogo } from '@/components/brand-logo';
export const Route=createFileRoute('/resources')({head:()=>({meta:[{title:'Freelance Business Guides — Freelancer OS'},{name:'description',content:'Practical guides to pricing creative projects, writing proposals and managing freelance project cash flow.'}],links:[{rel:'canonical',href:'https://freelancer-os-toolkit.higgsfield.app/resources'}]}),component:Resources});
const guides=[
 {id:'pricing',n:'01',category:'PRICING',title:'How to price creative freelance projects without guessing',intro:'A reliable quote starts with your real costs and capacity—not with copying another freelancer’s rate.',steps:[['Calculate your monthly floor','Add the income you need to pay yourself to your recurring business costs. Include software, equipment, internet, workspace and other overheads.'],['Estimate realistic billable hours','Do not assume every working hour can be sold. Leave room for admin, sales, revisions, learning, bookkeeping and time off.'],['Find your hourly floor','Divide the monthly amount by realistic billable hours. This gives you a planning baseline, not necessarily the price you should show a client.'],['Estimate the project effort','Break the brief into research, preparation, production, communication, revisions and delivery. Estimate each part separately.'],['Add a risk allowance','Unclear scope, rush timing and dependencies create risk. Make assumptions visible and price uncertainty deliberately.'],['Check the scope before sending','State exactly what is included, what is excluded, how many revisions are included and how extra work is approved.']],note:'A rate calculator can help you see the arithmetic. It cannot decide what the market will pay or replace your judgement about positioning and demand.'},
 {id:'proposals',n:'02',category:'PROPOSALS',title:'The structure of a creative project proposal clients can understand',intro:'A proposal is a decision document. It should make the problem, the work, the timeline and the investment easy to evaluate.',steps:[['Start with the client’s goal','Restate the outcome the client wants in plain language. This confirms that you understood the brief.'],['Describe the approach','Explain the main stages of work and why they are needed. Keep technical detail proportional to the project.'],['List tangible deliverables','Name each final item, its format where relevant and how it will be handed over. Avoid vague phrases such as “full service”.'],['Set boundaries','List exclusions, client responsibilities, dependencies and the number of revision rounds. Explain how scope changes are handled.'],['Show the timeline','Use stages and decision points. Make clear when the schedule begins and what could delay delivery.'],['Explain the investment and terms','State the total fee, payment milestones, taxes if applicable, proposal validity and what triggers the start of work.']],note:'A proposal is not a substitute for a signed contract where one is appropriate. Use written agreements that fit the project and the laws that apply.'},
 {id:'cashflow',n:'03',category:'CASH FLOW',title:'A simple cash-flow routine for independent freelancers',intro:'Revenue on a proposal is not cash in the bank. Track what has been agreed, what has been invoiced and what has actually arrived.',steps:[['Record the agreed project value','Keep the signed or approved amount separate from estimates and proposals that have not been accepted.'],['Agree payment milestones early','For larger projects, consider a deposit and milestone payments. Make due dates and conditions clear before work starts.'],['Track invoices and receipts separately','Record invoice issue date, due date, amount, amount received and remaining balance. Reconcile these against actual bank or payment records.'],['Review upcoming obligations','List recurring costs, contractor commitments, taxes and other payments that are due. Do not treat all collected cash as spendable income.'],['Follow up consistently','Use a polite, documented reminder process. Keep the message factual and refer to the agreed due date and invoice.'],['Review monthly','Compare cash received, expenses, outstanding balances and upcoming work. Use the pattern to improve future pricing and planning.']],note:'Freelancer OS is an organizational aid, not accounting, tax, legal or investment advice. Keep formal books and use qualified professional guidance where needed.'}
];
function Resources() {
  return (
    <main className="min-h-dvh bg-[#F4F7FB] text-[#1B2A41]">
      <header className="sticky top-0 z-20 border-b border-[#DCE4EF] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <a href="/" aria-label="Freelancer OS home"><BrandLogo markSize={36} /></a>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#62738B] sm:flex" aria-label="Main navigation">
            <a href="/#workflow" className="hover:text-[#1B2A41]">How it works</a>
            <a href="/resources" aria-current="page" className="text-[#4968E8]">Guides</a>
          </nav>
          <a href="/app" className="fos-primary-button min-h-10 rounded-xl px-4 text-xs">Open workspace <span className="ml-2">↗</span></a>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 pb-14 pt-16 lg:px-10 lg:pb-20 lg:pt-24">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#4968E8]">THE FREELANCE BUSINESS PLAYBOOK</p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.04] tracking-[-.055em] sm:text-6xl">Practical systems for better freelance work.</h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[#62738B]">Straightforward guides to pricing, proposals and cash flow. Built for designers, photographers, videographers, editors and independent creative professionals.</p>
        </div>
        <div className="mt-9 flex flex-wrap gap-2">
          {guides.map((guide) => <a key={guide.id} href={`#${guide.id}`} className="inline-flex min-h-10 items-center rounded-full border border-[#DCE4EF] bg-white px-4 text-xs font-medium text-[#62738B] transition hover:border-[#4968E8] hover:text-[#4968E8]">{guide.n} · {guide.category.toLowerCase()}</a>)}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
        {guides.map((guide) => (
          <article id={guide.id} key={guide.id} className="scroll-mt-28 border-t border-[#DCE4EF] py-12 sm:py-16">
            <div className="grid gap-10 lg:grid-cols-[.75fr_1.25fr] lg:gap-20">
              <div className="max-w-md">
                <p className="text-xs font-bold tracking-[.16em] text-[#4968E8]">GUIDE {guide.n} / {guide.category}</p>
                <h2 className="mt-4 text-2xl font-semibold leading-tight tracking-[-.035em] sm:text-3xl">{guide.title}</h2>
                <p className="mt-4 text-sm leading-7 text-[#62738B]">{guide.intro}</p>
              </div>
              <div>
                <ol className="space-y-7">
                  {guide.steps.map(([title, body], index) => (
                    <li key={title} className="grid grid-cols-[36px_1fr] gap-4">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#EEF1FF] text-xs font-semibold text-[#4968E8]">{index + 1}</span>
                      <div>
                        <h3 className="text-sm font-semibold text-[#1B2A41]">{title}</h3>
                        <p className="mt-2 text-sm leading-7 text-[#62738B]">{body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <aside className="mt-8 fos-card p-5 sm:p-6">
                  <p className="text-xs font-bold uppercase tracking-[.16em] text-[#4968E8]">Keep in mind</p>
                  <p className="mt-2 text-sm leading-6 text-[#62738B]">{guide.note}</p>
                </aside>
              </div>
            </div>
          </article>
        ))}

        <section className="mt-8 overflow-hidden rounded-[28px] bg-[#1B2A41] p-8 text-white sm:p-12 lg:p-14">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#AFC0FF]">PUT THE SYSTEM INTO PRACTICE</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.04em] sm:text-4xl">Less guessing. More control over your creative business.</h2>
            <p className="mt-4 text-sm leading-7 text-white/75">Try the pricing calculator, client and project tracker, proposal builder and simple money overview.</p>
            <a href="/app" className="mt-7 inline-flex min-h-11 items-center rounded-xl bg-white px-5 text-sm font-semibold text-[#1B2A41] transition hover:bg-[#EEF1FF]">Explore the workspace <span className="ml-2">↗</span></a>
          </div>
        </section>
      </div>
      <footer className="border-t border-[#DCE4EF] bg-white px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 text-xs text-[#65758B] sm:flex-row sm:items-center lg:px-4">
          <div className="flex items-center gap-3"><BrandLogo markSize={28} /><span>© {new Date().getFullYear()} Freelancer OS</span></div>
          <div className="flex gap-5"><a href="/" className="hover:text-[#1B2A41]">Home</a><a href="/app" className="hover:text-[#1B2A41]">Workspace</a><a href="/account" className="hover:text-[#1B2A41]">Account</a></div>
        </div>
      </footer>
    </main>
  );
}
