import { useMemo, useState } from "react";
import {
  createPageSection,
  parsePageContent,
  type PageContent,
  type PageSection,
  type PageSectionType,
} from "@/lib/pages-content";
import { PageContentRenderer } from "@/components/page-content-renderer";

type PageEditorProps = {
  pageName:string;
  pageSlug:string;
  initialContent:string;
  initialSeoTitle:string;
  initialSeoDescription:string;
  saving:boolean;
  onSave:(content:PageContent,seoTitle:string,seoDescription:string)=>void;
  onClose:()=>void;
};
const SECTION_TYPES:PageSectionType[]=["hero","text","services","contact","faq","cta"];
const SECTION_LABELS:Record<PageSectionType,string>={hero:"Hero",text:"Text",services:"Services",contact:"Contact details",faq:"FAQ",cta:"Call to action"};
const emptyContent:PageContent={schemaVersion:1,sections:[]};

export function PageEditor({pageName,pageSlug,initialContent,initialSeoTitle,initialSeoDescription,saving,onSave,onClose}:PageEditorProps) {
  const parsed=parsePageContent(initialContent);
  const [sections,setSections]=useState<PageSection[]>(parsed?.sections||[]);
  const [seoTitle,setSeoTitle]=useState(initialSeoTitle);
  const [seoDescription,setSeoDescription]=useState(initialSeoDescription);
  const [addingType,setAddingType]=useState<PageSectionType>("hero");
  const [preview,setPreview]=useState(false);
  const [previewDevice,setPreviewDevice]=useState<"desktop"|"tablet"|"mobile">("desktop");
  const [localError,setLocalError]=useState("");
  const content=useMemo(()=>parsePageContent({schemaVersion:1,sections})||emptyContent,[sections]);
  const field="mt-1 w-full rounded-xl border border-[var(--core-color-border-default)] bg-white px-3 py-2.5 text-sm text-[var(--core-color-text-primary)] outline-none focus:border-[var(--core-color-accent)]";
  const label="block text-xs font-medium text-[var(--core-color-text-secondary)]";

  function updateSection(id:string,update:(section:PageSection)=>PageSection) {
    setSections(current=>current.map(section=>section.id===id?update(section):section));
  }
  function moveSection(index:number,direction:-1|1) {
    const next=index+direction;
    if(next<0||next>=sections.length)return;
    setSections(current=>{const copy=[...current];[copy[index],copy[next]]=[copy[next],copy[index]];return copy;});
  }
  function addSection() {
    if(sections.length>=20){setLocalError("A Page can contain up to 20 sections.");return;}
    setSections(current=>[...current,createPageSection(addingType)]);
    setLocalError("");
    setPreview(false);
  }
  function save() {
    const safe=parsePageContent({schemaVersion:1,sections});
    if(!safe){setLocalError("One of the sections contains invalid content. Review the fields and try again.");return;}
    setLocalError("");
    onSave(safe,seoTitle.trim(),seoDescription.trim());
  }

  return <div className="fixed inset-0 z-[70] flex items-stretch justify-center bg-[var(--core-color-accent)]/60 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-label={"Edit "+pageName}>
    <div className="flex max-h-dvh w-full max-w-6xl flex-col overflow-hidden bg-[var(--core-color-canvas)] shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl">
      <header className="flex items-center justify-between gap-4 border-b border-[var(--core-color-border-default)] bg-white px-5 py-4 sm:px-7">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">PAGE EDITOR</p><h2 className="mt-1 text-lg font-semibold text-[var(--core-color-text-primary)]">{pageName}</h2></div>
        <div className="flex items-center gap-2"><button type="button" onClick={()=>setPreview(value=>!value)} className="rounded-xl border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)]">{preview?"Edit sections":"Preview"}</button><button type="button" onClick={onClose} className="rounded-xl px-3 py-2 text-xs font-semibold text-[var(--core-color-text-secondary)]">Close</button></div>
      </header>
      {preview?<div className="flex-1 overflow-y-auto px-5 py-8 sm:px-10"><div className="mx-auto max-w-5xl space-y-5"><div className="rounded-2xl border border-dashed border-[var(--core-color-border-default)] bg-white p-4 text-center text-xs text-[var(--core-color-text-muted)]">Private preview · only workspace members can see this draft</div><PageContentRenderer content={content}/></div></div>:
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="grid h-full lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)]">
        <div className="min-h-0 overflow-y-auto p-5 sm:p-7">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--core-color-border-default)] bg-white p-4 sm:flex-row sm:items-end">
            <label className={label+" flex-1"}>Add a section<select className={field} value={addingType} onChange={event=>setAddingType(event.target.value as PageSectionType)}>{SECTION_TYPES.map(type=><option key={type} value={type}>{SECTION_LABELS[type]}</option>)}</select></label>
            <button type="button" onClick={addSection} disabled={sections.length>=20} className="rounded-xl bg-[var(--core-color-accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">Add section</button>
          </div>
          <section className="mt-5 rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:p-6">
            <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">SEARCH & SHARING</p><h3 className="mt-2 text-base font-semibold text-[var(--core-color-text-primary)]">Search appearance</h3><p className="mt-1 text-xs leading-5 text-[var(--core-color-text-muted)]">Choose the title and description people see when this Page appears in search results or is shared.</p></div>
            <div className="mt-4 grid gap-3">
              <label className={label}>Search title <span className="text-[var(--core-color-text-muted)]">({seoTitle.length}/120)</span><input className={field} maxLength={120} value={seoTitle} onChange={event=>setSeoTitle(event.target.value)} placeholder={pageName+" — CORE"}/></label>
              <label className={label}>Search description <span className="text-[var(--core-color-text-muted)]">({seoDescription.length}/300)</span><textarea className={field} rows={3} maxLength={300} value={seoDescription} onChange={event=>setSeoDescription(event.target.value)} placeholder="Describe what visitors will find on this Page."/></label>
            </div>
            <div className="mt-4 rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[.14em] text-[var(--core-color-text-muted)]">SEARCH PREVIEW</p>
              <p className="mt-2 text-sm font-semibold text-[var(--core-color-accent-hover)]">{seoTitle.trim()||pageName+" — CORE"}</p>
              <p className="mt-1 text-xs text-[var(--core-color-text-muted)]">core.crt.rw/{pageSlug}</p>
              <p className="mt-2 text-xs leading-5 text-[var(--core-color-text-secondary)]">{seoDescription.trim()||"Your Page description will appear here when you add one."}</p>
            </div>
          </section>
          {!sections.length&&<div className="mt-5 rounded-2xl border border-dashed border-[var(--core-color-border-default)] bg-white p-10 text-center"><h3 className="text-lg font-semibold text-[var(--core-color-text-primary)]">Start with a clear introduction</h3><p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">Add a hero section, explain what you offer, and give visitors a clear next step.</p></div>}
          <div className="mt-5 space-y-4">
            {sections.map((section,index)=><article key={section.id} className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-[var(--core-color-border-default)] pb-3"><div className="flex items-center gap-3"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--core-color-surface-muted)] text-xs font-semibold text-[var(--core-color-accent-hover)]">{index+1}</span><div><p className="text-xs font-semibold text-[var(--core-color-text-primary)]">{SECTION_LABELS[section.type]}</p><p className="text-xs text-[var(--core-color-text-muted)]">Page section</p></div></div><div className="flex items-center gap-1"><button type="button" disabled={index===0} onClick={()=>moveSection(index,-1)} aria-label="Move section up" className="rounded-lg px-2 py-1 text-sm text-[var(--core-color-text-secondary)] disabled:opacity-25">↑</button><button type="button" disabled={index===sections.length-1} onClick={()=>moveSection(index,1)} aria-label="Move section down" className="rounded-lg px-2 py-1 text-sm text-[var(--core-color-text-secondary)] disabled:opacity-25">↓</button><button type="button" onClick={()=>setSections(current=>current.filter(item=>item.id!==section.id))} className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--core-color-danger-text)]">Remove</button></div></div>
              {section.type==="hero"&&<div className="grid gap-3"><label className={label}>Headline<input className={field} maxLength={120} value={section.title} onChange={event=>updateSection(section.id,current=>current.type==="hero"?{...current,title:event.target.value}:current)}/></label><label className={label}>Supporting text<textarea className={field} rows={3} maxLength={600} value={section.subtitle} onChange={event=>updateSection(section.id,current=>current.type==="hero"?{...current,subtitle:event.target.value}:current)}/></label><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Button label<input className={field} maxLength={60} value={section.buttonLabel} onChange={event=>updateSection(section.id,current=>current.type==="hero"?{...current,buttonLabel:event.target.value}:current)}/></label><label className={label}>Button link<input className={field} maxLength={500} placeholder="/contact or https://…" value={section.buttonUrl} onChange={event=>updateSection(section.id,current=>current.type==="hero"?{...current,buttonUrl:event.target.value}:current)}/></label></div></div>}
              {section.type==="text"&&<div className="grid gap-3"><label className={label}>Heading<input className={field} maxLength={120} value={section.heading} onChange={event=>updateSection(section.id,current=>current.type==="text"?{...current,heading:event.target.value}:current)}/></label><label className={label}>Body<textarea className={field} rows={6} maxLength={4000} value={section.body} onChange={event=>updateSection(section.id,current=>current.type==="text"?{...current,body:event.target.value}:current)}/></label></div>}
              {section.type==="services"&&<div className="grid gap-3"><label className={label}>Section heading<input className={field} maxLength={120} value={section.heading} onChange={event=>updateSection(section.id,current=>current.type==="services"?{...current,heading:event.target.value}:current)}/></label>{section.items.map((item,itemIndex)=><div key={itemIndex} className="grid gap-2 rounded-xl bg-[var(--core-color-canvas)] p-3 sm:grid-cols-2"><label className={label}>Service name<input className={field} maxLength={120} value={item.title} onChange={event=>updateSection(section.id,current=>current.type==="services"?{...current,items:current.items.map((entry,i)=>i===itemIndex?{...entry,title:event.target.value}:entry)}:current)}/></label><label className={label}>Description<input className={field} maxLength={600} value={item.description} onChange={event=>updateSection(section.id,current=>current.type==="services"?{...current,items:current.items.map((entry,i)=>i===itemIndex?{...entry,description:event.target.value}:entry)}:current)}/></label><button type="button" onClick={()=>updateSection(section.id,current=>current.type==="services"?{...current,items:current.items.filter((_,i)=>i!==itemIndex)}:current)} className="text-left text-xs font-semibold text-[var(--core-color-danger-text)]">Remove service</button></div>)}<button type="button" disabled={section.items.length>=12} onClick={()=>updateSection(section.id,current=>current.type==="services"?{...current,items:[...current.items,{title:"New service",description:"Describe this service."}]}:current)} className="justify-self-start rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-40">Add service</button></div>}
              {section.type==="contact"&&<div className="grid gap-3 sm:grid-cols-2"><label className={label}>Heading<input className={field} maxLength={120} value={section.heading} onChange={event=>updateSection(section.id,current=>current.type==="contact"?{...current,heading:event.target.value}:current)}/></label><label className={label}>Email<input className={field} type="email" maxLength={254} value={section.email} onChange={event=>updateSection(section.id,current=>current.type==="contact"?{...current,email:event.target.value}:current)}/></label><label className={label}>Phone<input className={field} maxLength={40} value={section.phone} onChange={event=>updateSection(section.id,current=>current.type==="contact"?{...current,phone:event.target.value}:current)}/></label><label className={label}>Location<input className={field} maxLength={200} value={section.location} onChange={event=>updateSection(section.id,current=>current.type==="contact"?{...current,location:event.target.value}:current)}/></label></div>}
              {section.type==="faq"&&<div className="grid gap-3"><label className={label}>Heading<input className={field} maxLength={120} value={section.heading} onChange={event=>updateSection(section.id,current=>current.type==="faq"?{...current,heading:event.target.value}:current)}/></label>{section.items.map((item,itemIndex)=><div key={itemIndex} className="grid gap-2 rounded-xl bg-[var(--core-color-canvas)] p-3"><label className={label}>Question<input className={field} maxLength={240} value={item.question} onChange={event=>updateSection(section.id,current=>current.type==="faq"?{...current,items:current.items.map((entry,i)=>i===itemIndex?{...entry,question:event.target.value}:entry)}:current)}/></label><label className={label}>Answer<textarea className={field} rows={3} maxLength={1200} value={item.answer} onChange={event=>updateSection(section.id,current=>current.type==="faq"?{...current,items:current.items.map((entry,i)=>i===itemIndex?{...entry,answer:event.target.value}:entry)}:current)}/></label><button type="button" onClick={()=>updateSection(section.id,current=>current.type==="faq"?{...current,items:current.items.filter((_,i)=>i!==itemIndex)}:current)} className="justify-self-start text-xs font-semibold text-[var(--core-color-danger-text)]">Remove question</button></div>)}<button type="button" disabled={section.items.length>=12} onClick={()=>updateSection(section.id,current=>current.type==="faq"?{...current,items:[...current.items,{question:"New question",answer:"Add an answer."}]}:current)} className="justify-self-start rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-40">Add question</button></div>}
              {section.type==="cta"&&<div className="grid gap-3"><label className={label}>Heading<input className={field} maxLength={120} value={section.heading} onChange={event=>updateSection(section.id,current=>current.type==="cta"?{...current,heading:event.target.value}:current)}/></label><label className={label}>Supporting text<textarea className={field} rows={3} maxLength={600} value={section.body} onChange={event=>updateSection(section.id,current=>current.type==="cta"?{...current,body:event.target.value}:current)}/></label><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Button label<input className={field} maxLength={60} value={section.buttonLabel} onChange={event=>updateSection(section.id,current=>current.type==="cta"?{...current,buttonLabel:event.target.value}:current)}/></label><label className={label}>Button link<input className={field} maxLength={500} placeholder="/contact or https://…" value={section.buttonUrl} onChange={event=>updateSection(section.id,current=>current.type==="cta"?{...current,buttonUrl:event.target.value}:current)}/></label></div></div>}
            </article>)}
          </div>
          {localError&&<p role="alert" className="mt-4 text-sm text-[var(--core-color-danger-text)]">{localError}</p>}
        </div>
        </div>
        <aside className="hidden min-h-0 overflow-y-auto border-l border-[var(--core-color-border-default)] bg-white p-4 lg:block" aria-label="Live Page preview">
          <div className="sticky top-0 z-10 bg-white pb-4">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">LIVE PREVIEW</p><p className="mt-1 text-xs text-[var(--core-color-text-muted)]">Updates as you edit</p></div>
              <span className="rounded-full bg-[var(--core-color-surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--core-color-accent-hover)]">Private draft</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[var(--core-color-canvas)] p-1" role="group" aria-label="Preview size">
              <button type="button" aria-pressed={previewDevice==="desktop"} onClick={()=>setPreviewDevice("desktop")} className={"rounded-lg px-2 py-2 text-xs font-semibold "+(previewDevice==="desktop"?"bg-white text-[var(--core-color-text-primary)] shadow-sm":"text-[var(--core-color-text-muted)]")}>Desktop</button>
              <button type="button" aria-pressed={previewDevice==="tablet"} onClick={()=>setPreviewDevice("tablet")} className={"rounded-lg px-2 py-2 text-xs font-semibold "+(previewDevice==="tablet"?"bg-white text-[var(--core-color-text-primary)] shadow-sm":"text-[var(--core-color-text-muted)]")}>Tablet</button>
              <button type="button" aria-pressed={previewDevice==="mobile"} onClick={()=>setPreviewDevice("mobile")} className={"rounded-lg px-2 py-2 text-xs font-semibold "+(previewDevice==="mobile"?"bg-white text-[var(--core-color-text-primary)] shadow-sm":"text-[var(--core-color-text-muted)]")}>Mobile</button>
            </div>
          </div>
          <div className="overflow-x-auto pb-2"><div className="rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] p-2 shadow-sm" style={{width:previewDevice==="mobile"?"390px":previewDevice==="tablet"?"768px":"1024px"}}>
            <div className="mb-2 flex items-center gap-1.5 rounded-md bg-white px-2 py-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-surface-muted)]"/><span className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-surface-muted)]"/><span className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-surface-muted)]"/><span className="ml-2 truncate text-[9px] text-[var(--core-color-text-muted)]">core.crt.rw/{pageSlug}</span></div>
            <div className="max-h-[calc(92dvh-220px)] overflow-y-auto rounded-lg bg-[var(--core-color-canvas)]"><div className="p-2"><PageContentRenderer content={content}/></div></div>
          </div></div>
        </aside>
        </div>
      </div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--core-color-border-default)] bg-white px-5 py-4 sm:px-7">
        <p className="text-xs text-[var(--core-color-text-muted)]">Draft changes stay private until you publish the Page.</p>
        <div className="flex gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-[var(--core-color-border-default)] px-4 py-3 text-xs font-semibold text-[var(--core-color-text-secondary)]">Cancel</button><button type="button" disabled={saving||preview} onClick={save} className="rounded-xl bg-[var(--core-color-accent)] px-5 py-3 text-xs font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Save draft"}</button></div>
      </footer>
    </div>
  </div>;
}
