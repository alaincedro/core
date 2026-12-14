import type { PageContent, PageSection } from "@/lib/pages-content";

export function PageContentRenderer({content}:{content:PageContent}) {
  return <div className="space-y-5">
    {content.sections.map(section=><PageSectionView key={section.id} section={section}/>)}
  </div>;
}

function PageSectionView({section}:{section:PageSection}) {
  if(section.type==="hero")return <section className="rounded-[2rem] bg-[#17231D] px-7 py-14 text-white sm:px-12 sm:py-20">
    <div className="mx-auto max-w-5xl"><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#B7C9B8]">WELCOME</p><h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-[-.055em] sm:text-6xl">{section.title}</h1>{section.subtitle&&<p className="mt-5 max-w-2xl text-base leading-8 text-[#D0D8D0]">{section.subtitle}</p>}{section.buttonLabel&&section.buttonUrl&&<a href={section.buttonUrl} className="mt-8 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#17231D]">{section.buttonLabel}</a>}</div>
  </section>;
  if(section.type==="text")return <section className="mx-auto max-w-5xl rounded-3xl bg-white px-7 py-10 sm:px-12"><h2 className="text-2xl font-semibold tracking-tight text-[#17231D] sm:text-3xl">{section.heading}</h2><p className="mt-4 whitespace-pre-line text-sm leading-8 text-[#626D64]">{section.body}</p></section>;
  if(section.type==="services")return <section className="mx-auto max-w-5xl px-2 py-8 sm:px-0"><h2 className="text-2xl font-semibold tracking-tight text-[#17231D] sm:text-3xl">{section.heading}</h2><div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{section.items.map((item,index)=><article key={index} className="rounded-2xl border border-[#E5E9E1] bg-white p-6"><span className="text-xs font-semibold text-[#68806A]">0{index+1}</span><h3 className="mt-3 text-lg font-semibold text-[#17231D]">{item.title}</h3><p className="mt-2 text-sm leading-6 text-[#626D64]">{item.description}</p></article>)}</div></section>;
  if(section.type==="contact")return <section className="mx-auto max-w-5xl rounded-3xl border border-[#E5E9E1] bg-white p-7 sm:p-10"><h2 className="text-2xl font-semibold text-[#17231D]">{section.heading}</h2><div className="mt-5 grid gap-4 sm:grid-cols-3">{section.email&&<a href={"mailto:"+section.email} className="rounded-xl bg-[#F5F7F2] p-4 text-sm text-[#315C3A]">{section.email}</a>}{section.phone&&<a href={"tel:"+section.phone.replace(/[^+0-9]/g,"")} className="rounded-xl bg-[#F5F7F2] p-4 text-sm text-[#315C3A]">{section.phone}</a>}{section.location&&<p className="rounded-xl bg-[#F5F7F2] p-4 text-sm text-[#626D64]">{section.location}</p>}</div></section>;
  if(section.type==="faq")return <section className="mx-auto max-w-4xl px-2 py-8 sm:px-0"><h2 className="text-2xl font-semibold text-[#17231D] sm:text-3xl">{section.heading}</h2><div className="mt-5 space-y-2">{section.items.map((item,index)=><details key={index} className="rounded-xl border border-[#E5E9E1] bg-white p-5"><summary className="cursor-pointer text-sm font-semibold text-[#17231D]">{item.question}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#626D64]">{item.answer}</p></details>)}</div></section>;
  if(section.type==="cta")return <section className="mx-auto max-w-5xl rounded-3xl bg-[#EAF1E8] px-7 py-10 sm:px-12"><h2 className="text-2xl font-semibold tracking-tight text-[#17231D] sm:text-3xl">{section.heading}</h2>{section.body&&<p className="mt-3 max-w-2xl text-sm leading-7 text-[#626D64]">{section.body}</p>}{section.buttonLabel&&section.buttonUrl&&<a href={section.buttonUrl} className="mt-6 inline-flex rounded-full bg-[#17231D] px-6 py-3 text-sm font-semibold text-white">{section.buttonLabel}</a>}</section>;
  return null;
}
