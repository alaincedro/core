import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { isValidPageSlug, normalizePageSlug, type PageType } from "@/lib/pages";
import { PAGE_TEMPLATES, defaultPageTemplateForType, type PageContent, type PageTemplateId } from "@/lib/pages-content";
import type { PageDomainDto } from "@/lib/pages-domains.server";
const LazyPageEditor = lazy(() => import("@/components/page-editor").then(module => ({default:module.PageEditor})));

type PageRecord = {
  id:string;
  name:string;
  slug:string;
  page_type:PageType;
  status:"draft"|"published"|"archived"|"suspended";
  is_discoverable:number;
  version:number;
  created_at?:string;
  updated_at?:string;
  content_json:string;
  seo_title:string;
  seo_description:string;
};
type PagesWorkspaceProps = {
  organizationId:string;
  organizationName:string;
  canManage:boolean;
  onOpenIntegrations:()=>void;
};
const PAGE_TYPE_LABELS:Record<PageType,string> = {
  business:"Business",
  personal:"Personal",
  store:"Store",
  portfolio:"Portfolio",
  booking:"Booking",
  landing:"Landing",
  organization:"Organization",
};
const CREATABLE_PAGE_TYPES:PageType[] = ["business","personal","portfolio","booking","landing","organization"];

export function PagesWorkspace({organizationId,organizationName,canManage,onOpenIntegrations}:PagesWorkspaceProps) {
  const [pages,setPages]=useState<PageRecord[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [shopSlug,setShopSlug]=useState("");
  const [shopLoaded,setShopLoaded]=useState(false);
  const [shopError,setShopError]=useState("");
  const [newName,setNewName]=useState("");
  const [newSlug,setNewSlug]=useState("");
  const [newType,setNewType]=useState<PageType>("business");
  const [newTemplate,setNewTemplate]=useState<PageTemplateId>("business");
  const [pageDrafts,setPageDrafts]=useState<Record<string,{name:string;slug:string}>>({});
  const [notice,setNotice]=useState("");
  const [editingPageId,setEditingPageId]=useState<string|null>(null);
  const [editorSaving,setEditorSaving]=useState(false);
  const [historyPageId,setHistoryPageId]=useState<string|null>(null);
  const [publicationHistory,setPublicationHistory]=useState<Record<string,{id:string;page_version:number;name:string;slug:string;seo_title:string;seo_description:string;published_at:string;is_current:number}[]>>({});
  const [domainBusy,setDomainBusy]=useState(false);
  const [domainPanelPageId,setDomainPanelPageId]=useState<string|null>(null);
  const [domainSettings,setDomainSettings]=useState<Record<string,{configured:boolean;cnameTarget:string|null;domain:PageDomainDto|null}>>({});
  const [domainDrafts,setDomainDrafts]=useState<Record<string,string>>({});
  const [copiedDomainValue,setCopiedDomainValue]=useState("");

  const shopPage=pages.find(page=>page.page_type==="store")||null;
  const otherPages=useMemo(()=>pages.filter(page=>page.page_type!=="store"&&page.status!=="archived"),[pages]);

  async function loadPages() {
    setLoading(true);setError("");
    try {
      const response=await fetch("/api/pages?organizationId="+encodeURIComponent(organizationId),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Pages could not be loaded.");
      const records=Array.isArray(data.pages)?data.pages as PageRecord[]:[];
      setPages(records);
      setPageDrafts(Object.fromEntries(records.map(page=>[page.id,{name:page.name,slug:page.slug}])));
      if(canManage){
        const shopResponse=await fetch("/api/storefront/shop?organizationId="+encodeURIComponent(organizationId),{cache:"no-store"});
        const shopData=await shopResponse.json();
        if(!shopResponse.ok)throw new Error(shopData.error||"Store Page settings could not be loaded.");
        setShopSlug(shopData.storefront?.slug||normalizePageSlug(organizationName));
      }
    } catch(reason) {
      setError(reason instanceof Error?reason.message:"Pages could not be loaded.");
    } finally {setLoading(false);setShopLoaded(true);}
  }

  useEffect(()=>{void loadPages();},[organizationId,canManage,organizationName]);

  async function saveShopAddress() {
    if(!isValidPageSlug(normalizePageSlug(shopSlug))) {setShopError("Use 3–30 characters: lowercase letters, numbers and single hyphens.");return;}
    setBusy(true);setShopError("");setNotice("");
    try {
      const response=await fetch("/api/storefront/shop",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,slug:normalizePageSlug(shopSlug)})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Store Page could not be published.");
      setShopSlug(data.storefront.slug);
      setNotice("Your Store Page is published and ready to share.");
      await loadPages();
    } catch(reason) {setShopError(reason instanceof Error?reason.message:"Store Page could not be published.");}
    finally {setBusy(false);}
  }

  async function createPage(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!newName.trim())return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,name:newName,slug:newSlug,pageType:newType,templateId:newTemplate})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Page could not be created.");
      setNewName("");setNewSlug("");setNewType("business");setNewTemplate("business");
      setNotice("Draft Page created. Your content remains private until you publish it.");
      await loadPages();
    } catch(reason) {setError(reason instanceof Error?reason.message:"Page could not be created.");}
    finally {setBusy(false);}
  }

  async function savePage(page:PageRecord) {
    const draft=pageDrafts[page.id]||{name:page.name,slug:page.slug};
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id,name:draft.name,slug:draft.slug})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Page details could not be saved.");
      setNotice("Page details saved.");
      await loadPages();
    } catch(reason) {setError(reason instanceof Error?reason.message:"Page details could not be saved.");}
    finally {setBusy(false);}
  }

  async function savePageContent(page:PageRecord,content:PageContent,seoTitle:string,seoDescription:string) {
    setEditorSaving(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id,content,seoTitle,seoDescription})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Page content could not be saved.");
      setNotice("Your Page draft has been saved privately.");
      await loadPages();
    } catch(reason) {setError(reason instanceof Error?reason.message:"Page content could not be saved.");}
    finally {setEditorSaving(false);}
  }

  async function setPagePublished(page:PageRecord,publish:boolean) {
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages/publish",{method:publish?"POST":"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||(publish?"Page could not be published.":"Page could not be unpublished."));
      setNotice(publish?"Your Page is live at core.crt.rw/"+page.slug+".":"Your Page is now private. Its published snapshot has been retained.");
      await loadPages();
    } catch(reason) {setError(reason instanceof Error?reason.message:(publish?"Page could not be published.":"Page could not be unpublished."));}
    finally {setBusy(false);}
  }

  async function refreshPublicationHistory(page:PageRecord) {
    const response=await fetch("/api/pages/history?organizationId="+encodeURIComponent(organizationId)+"&pageId="+encodeURIComponent(page.id),{cache:"no-store"});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Publication history could not be loaded.");
    setPublicationHistory(current=>({...current,[page.id]:Array.isArray(data.publications)?data.publications:[]}));
  }

  async function loadPublicationHistory(page:PageRecord) {
    if(historyPageId===page.id){setHistoryPageId(null);return;}
    setHistoryPageId(page.id);
    try { await refreshPublicationHistory(page); }
    catch(reason) {setError(reason instanceof Error?reason.message:"Publication history could not be loaded.");}
  }

  async function restorePublication(page:PageRecord,publicationId:string,version:number) {
    if(!confirm("Restore version "+version+" as the new live version of “"+page.name+"”?"))return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages/history",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id,publicationId})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Page version could not be restored.");
      setNotice("Version "+version+" restored and published as a new live version.");
      await loadPages();
      await refreshPublicationHistory(page);
    } catch(reason) {setError(reason instanceof Error?reason.message:"Page version could not be restored.");}
    finally {setBusy(false);}
  }

  async function loadDomainSettings(page:PageRecord) {
    if(domainPanelPageId===page.id){setDomainPanelPageId(null);return;}
    setDomainPanelPageId(page.id);setDomainBusy(true);setError("");
    try {
      const response=await fetch("/api/pages/domains?organizationId="+encodeURIComponent(organizationId)+"&pageId="+encodeURIComponent(page.id),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Domain settings could not be loaded.");
      setDomainSettings(current=>({...current,[page.id]:{configured:Boolean(data.configured),cnameTarget:typeof data.cnameTarget==="string"?data.cnameTarget:null,domain:data.domain||null}}));
      if(data.domain?.hostname)setDomainDrafts(current=>({...current,[page.id]:data.domain.hostname}));
    } catch(reason) {setError(reason instanceof Error?reason.message:"Domain settings could not be loaded.");}
    finally {setDomainBusy(false);}
  }

  async function createPageDomain(page:PageRecord) {
    const hostname=(domainDrafts[page.id]||"").trim();
    if(!hostname)return;
    setDomainBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages/domains",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id,hostname})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Custom domain could not be connected.");
      setDomainSettings(current=>{const previous=current[page.id]||{configured:true,cnameTarget:null,domain:null};return {...current,[page.id]:{...previous,configured:true,domain:data.domain||null}};});
      setNotice("Domain request created. Add the DNS records shown below, then refresh its status.");
    } catch(reason) {setError(reason instanceof Error?reason.message:"Custom domain could not be connected.");}
    finally {setDomainBusy(false);}
  }

  async function refreshPageDomain(page:PageRecord) {
    setDomainBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages/domains",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Domain status could not be refreshed.");
      setDomainSettings(current=>{const previous=current[page.id]||{configured:true,cnameTarget:null,domain:null};return {...current,[page.id]:{...previous,domain:data.domain||null}};});
      setNotice(data.domain?.status==="active"?"Custom domain and certificate are active.":"Domain status refreshed. Complete any remaining DNS or certificate checks.");
    } catch(reason) {setError(reason instanceof Error?reason.message:"Domain status could not be refreshed.");}
    finally {setDomainBusy(false);}
  }

  async function removePageDomain(page:PageRecord) {
    const domain=domainSettings[page.id]?.domain;
    if(!domain||!confirm("Disconnect "+domain.hostname+" from this Page? Its Cloudflare custom hostname and certificate will be removed."))return;
    setDomainBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages/domains",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Custom domain could not be removed.");
      setDomainSettings(current=>({...current,[page.id]:{...current[page.id],domain:null}}));
      setDomainDrafts(current=>({...current,[page.id]:""}));
      setNotice("Custom domain disconnected.");
    } catch(reason) {setError(reason instanceof Error?reason.message:"Custom domain could not be removed.");}
    finally {setDomainBusy(false);}
  }

  async function copyDomainValue(value:string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedDomainValue(value);
      window.setTimeout(()=>setCopiedDomainValue(current=>current===value?"":current),1800);
    } catch {
      setError("Clipboard access is unavailable. Select and copy the DNS value manually.");
    }
  }

  function renderCopyableRecord(label:string,value:string) {
    return <div className="mt-2 flex min-w-0 items-center gap-2">
      <p className="min-w-0 flex-1 break-all text-xs text-[var(--core-color-accent-hover)]">{value}</p>
      <button type="button" onClick={()=>void copyDomainValue(value)} aria-label={"Copy "+label} className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--core-color-border-default)] bg-white px-2 py-1.5 text-xs font-semibold text-[var(--core-color-accent-hover)] hover:bg-[var(--core-color-canvas)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--core-color-accent)]">
        {copiedDomainValue===value?<svg viewBox="0 0 20 20" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 10 4 4 8-8"/></svg>:<svg viewBox="0 0 20 20" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="7" y="6" width="9" height="11" rx="1.5"/><path d="M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7"/></svg>}
        {copiedDomainValue===value?"Copied":"Copy"}
      </button>
    </div>;
  }

  function renderDomainPanel(page:PageRecord) {
    if(domainPanelPageId!==page.id)return null;
    const settings=domainSettings[page.id];
    const domain=settings?.domain;
    return <div className="mt-4 rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] p-4">
      <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-[var(--core-color-text-primary)]">Custom domain</p><button type="button" onClick={()=>setDomainPanelPageId(null)} className="text-xs text-[var(--core-color-text-muted)]">Close</button></div>
      {!settings?<p className="mt-3 text-xs text-[var(--core-color-text-muted)]">Loading domain settings…</p>:!settings.configured&&!domain?<p className="mt-3 rounded-lg border border-[var(--core-color-border-default)] bg-[var(--core-color-warning-bg)] p-3 text-xs leading-5 text-[var(--core-color-warning-text)]">Custom domains are not available yet. Your CORE address works in the meantime.</p>:!domain?<div className="mt-3 space-y-3">
        {page.status!=="published"?<p className="text-xs leading-5 text-[var(--core-color-text-muted)]">Publish this Page before connecting a custom domain.</p>:<><label className="block text-xs font-medium text-[var(--core-color-text-secondary)]">Your domain name<input value={domainDrafts[page.id]||""} onChange={event=>setDomainDrafts(current=>({...current,[page.id]:event.target.value}))} placeholder="www.example.com" maxLength={253} className="mt-2 w-full rounded-lg border border-[var(--core-color-border-default)] bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--core-color-accent)]"/></label><button type="button" disabled={domainBusy||!(domainDrafts[page.id]||"").trim()} onClick={()=>void createPageDomain(page)} className="rounded-lg bg-[var(--core-color-accent)] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{domainBusy?"Connecting…":"Connect domain"}</button><p className="text-xs leading-5 text-[var(--core-color-text-muted)]">Use a hostname such as www.example.com. Set the CNAME to DNS-only (not proxied); CORE verifies the target and provisions HTTPS after ownership checks.</p></>}
      </div>:<div className="mt-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-[var(--core-color-text-primary)]">{domain.hostname}</p><span className={"rounded-full px-2.5 py-1 text-xs font-semibold "+(domain.status==="active"?"bg-[var(--core-color-success-bg)] text-[var(--core-color-accent-hover)]":domain.status==="failed"?"bg-[var(--core-color-danger-bg)] text-[var(--core-color-danger-text)]":"bg-[var(--core-color-surface-muted)] text-[var(--core-color-warning-text)]")}>{domain.status==="active"?"Active":domain.status==="failed"?"Needs attention":"Pending"}</span></div>
        <div className="rounded-lg bg-white p-3"><p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--core-color-text-muted)]">DNS routing record</p><p className="mt-2 break-all text-xs text-[var(--core-color-text-primary)]">CNAME · {domain.hostname}</p>{renderCopyableRecord("CNAME target",domain.cnameTarget)}<p className="mt-2 text-xs leading-4 text-[var(--core-color-text-muted)]">CORE currently verifies DNS-only CNAME records on subdomains such as www.example.com. Redirect the apex/root domain to that hostname at your DNS provider.</p></div>
        <div className="rounded-lg bg-white p-3"><p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--core-color-text-muted)]">Domain ownership verification</p>{domain.ownershipTxtRecord?<><p className="mt-2 break-all text-xs text-[var(--core-color-text-primary)]">TXT · {domain.ownershipTxtRecord.name}</p>{renderCopyableRecord("domain ownership TXT value",domain.ownershipTxtRecord.value)}</>:<p className="mt-2 text-xs text-[var(--core-color-text-muted)]">Cloudflare is preparing the verification record. Refresh shortly.</p>}</div>
        <div className="rounded-lg bg-white p-3"><p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--core-color-text-muted)]">HTTPS certificate verification</p>{domain.certificateTxtRecords.length?domain.certificateTxtRecords.map((record,index)=><div key={record.txt_name+"-"+index} className="mt-2"><p className="break-all text-xs text-[var(--core-color-text-primary)]">TXT · {record.txt_name}</p>{renderCopyableRecord("certificate TXT value",record.txt_value)}</div>):<p className="mt-2 text-xs text-[var(--core-color-text-muted)]">Certificate validation records are not available yet. Refresh shortly.</p>}<p className="mt-2 text-xs text-[var(--core-color-text-muted)]">Cloudflare: {domain.cloudflareStatus} · Certificate: {domain.sslStatus} · DNS target: {domain.dnsStatus}</p>{domain.status==="active"&&<a href={"https://"+domain.hostname+"/"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--core-color-accent-hover)] underline">Open live domain <span aria-hidden="true">↗</span></a>}</div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={domainBusy} onClick={()=>void refreshPageDomain(page)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-50">Refresh status</button><button type="button" disabled={domainBusy} onClick={()=>void removePageDomain(page)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-danger-text)] disabled:opacity-50">Disconnect</button></div>
        <p className="text-xs leading-4 text-[var(--core-color-text-muted)]">Last checked: {domain.lastCheckedAt?new Date(domain.lastCheckedAt).toLocaleString():"Not checked yet"}</p>
      </div>}
    </div>;
  }

  async function archivePage(page:PageRecord) {
    if(!confirm("Archive “"+page.name+"”? Its public page will become unavailable. Products, orders, clients and other CORE records will remain untouched."))return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/pages",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,pageId:page.id})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Page could not be archived.");
      setNotice("Page archived. Its underlying CORE records were preserved.");
      await loadPages();
    } catch(reason) {setError(reason instanceof Error?reason.message:"Page could not be archived.");}
    finally {setBusy(false);}
  }

  return <div className="space-y-6">
    {notice&&<p role="status" className="rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-4 py-3 text-sm text-[var(--core-color-accent-hover)]">{notice}</p>}
    {error&&<p role="alert" className="rounded-xl border border-[var(--core-color-border-default)] bg-white px-4 py-3 text-sm text-[var(--core-color-danger-text)]">{error}</p>}

    {canManage&&<section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-base">Your shop address</h2><p className="mt-1 text-sm leading-6 text-[var(--core-color-text-secondary)]">One short address for customers to browse and order your products.</p></div>
        {shopPage&&<span className={"rounded-full px-3 py-1.5 text-xs font-semibold "+(shopPage.status==="published"?"bg-[var(--core-color-success-bg)] text-[var(--core-color-accent-hover)]":"bg-[var(--core-color-surface-muted)] text-[var(--core-color-warning-text)]")}>{shopPage.status==="published"?"Published":"Draft"}</span>}
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1 text-xs font-medium text-[var(--core-color-text-secondary)]">Shop username
          <div className="mt-2 flex overflow-hidden rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] focus-within:border-[var(--core-color-accent)]">
            <span className="flex items-center border-r border-[var(--core-color-border-default)] px-3 text-xs text-[var(--core-color-text-muted)]">core.crt.rw/</span>
            <input disabled={!shopLoaded||busy} className="min-w-0 flex-1 bg-white px-3 py-3 text-sm outline-none disabled:bg-[var(--core-color-canvas)]" value={shopSlug} onChange={event=>{setShopSlug(normalizePageSlug(event.target.value));setShopError("");}} placeholder="yourshop" maxLength={30}/>
          </div>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy||!shopLoaded} onClick={()=>void saveShopAddress()} className="rounded-xl bg-[var(--core-color-accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Saving…":shopPage?.status==="published"?"Save shop address":"Publish shop"}</button>
          {shopPage&&shopPage.status!=="archived"&&<button type="button" disabled={busy} onClick={()=>void archivePage(shopPage)} className="rounded-xl border border-[var(--core-color-border-default)] px-4 py-3 text-sm font-semibold text-[var(--core-color-danger-text)] disabled:opacity-50">Unpublish</button>}
        </div>
      </div>
      <p className="mt-2 text-xs text-[var(--core-color-text-muted)]">3–30 characters. Lowercase letters, numbers and single hyphens. The username must be unique.</p>
      {shopSlug&&shopPage?.status==="published"&&<a href={"/"+shopPage.slug} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-semibold text-[var(--core-color-accent-hover)] underline">Open your shop</a>}
      {shopError&&<p role="alert" className="mt-3 text-xs text-[var(--core-color-danger-text)]">{shopError}</p>}
      {shopPage&&<button type="button" disabled={domainBusy} onClick={()=>void loadDomainSettings(shopPage)} className="mt-4 rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-50">Custom domain settings</button>}
      {shopPage&&renderDomainPanel(shopPage)}
    </section>}

    <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-base">Create a page</h2><p className="mt-1 text-sm text-[var(--core-color-text-secondary)]">Pick a purpose and a layout. You can edit everything before publishing.</p></div>
      </div>
      {canManage?<form className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1.2fr_1fr_auto]" onSubmit={event=>void createPage(event)}>
        <label className="text-xs font-medium text-[var(--core-color-text-secondary)]">Page name<input required minLength={2} maxLength={120} value={newName} onChange={event=>{setNewName(event.target.value);setNewSlug(normalizePageSlug(event.target.value));}} placeholder="e.g. Cedro Studio" className="mt-2 w-full rounded-xl border border-[var(--core-color-border-default)] px-3 py-3 text-sm outline-none focus:border-[var(--core-color-accent)]"/></label>
        <label className="text-xs font-medium text-[var(--core-color-text-secondary)]">Page type<select value={newType} onChange={event=>{const type=event.target.value as PageType;setNewType(type);setNewTemplate(defaultPageTemplateForType(type));}} className="mt-2 w-full rounded-xl border border-[var(--core-color-border-default)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--core-color-accent)]">{CREATABLE_PAGE_TYPES.map(type=><option key={type} value={type}>{PAGE_TYPE_LABELS[type]}</option>)}</select></label>
        <label className="text-xs font-medium text-[var(--core-color-text-secondary)]">Starting layout<select value={newTemplate} onChange={event=>setNewTemplate(event.target.value as PageTemplateId)} className="mt-2 w-full rounded-xl border border-[var(--core-color-border-default)] bg-white px-3 py-3 text-sm outline-none focus:border-[var(--core-color-accent)]">{PAGE_TEMPLATES.filter(template=>template.pageTypes.includes(newType as "business"|"personal"|"portfolio"|"booking"|"landing"|"organization")).map(template=><option key={template.id} value={template.id}>{template.label}</option>)}</select><span className="mt-1 block text-xs leading-4 text-[var(--core-color-text-muted)]">{PAGE_TEMPLATES.find(template=>template.id===newTemplate)?.description}</span></label>
        <label className="text-xs font-medium text-[var(--core-color-text-secondary)]">CORE username<div className="mt-2 flex overflow-hidden rounded-xl border border-[var(--core-color-border-default)]"><span className="flex items-center border-r border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] px-2 text-xs text-[var(--core-color-text-muted)]">/</span><input required minLength={3} maxLength={30} value={newSlug} onChange={event=>setNewSlug(normalizePageSlug(event.target.value))} placeholder="your-page" className="min-w-0 flex-1 px-3 py-3 text-sm outline-none"/></div></label>
        <button type="submit" disabled={busy||!newName.trim()||!isValidPageSlug(normalizePageSlug(newSlug))} className="self-end rounded-xl bg-[var(--core-color-accent)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Saving…":"Create Page"}</button>
      </form>:<p className="mt-4 text-sm text-[var(--core-color-text-secondary)]">Only workspace owners and admins can create or manage Pages.</p>}
    </section>

    <section className="space-y-3">
      <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">Your pages</h3><span className="text-xs text-[var(--core-color-text-muted)]">{otherPages.length} {otherPages.length===1?"page":"pages"}</span></div>
      {loading?<p className="rounded-xl bg-white p-5 text-sm text-[var(--core-color-text-secondary)]">Loading Pages…</p>:otherPages.length?<div className="grid gap-3 lg:grid-cols-2">{otherPages.map(page=>{
        const draft=pageDrafts[page.id]||{name:page.name,slug:page.slug};
        return <article key={page.id} className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5">
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-text-muted)]">{PAGE_TYPE_LABELS[page.page_type]}</p><h4 className="mt-1 text-lg font-semibold">{page.name}</h4></div><span className="rounded-full bg-[var(--core-color-surface-muted)] px-3 py-1 text-xs font-semibold capitalize text-[var(--core-color-warning-text)]">{page.status}</span></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-[var(--core-color-text-secondary)]">Page name<input disabled={!canManage||busy||page.status!=="draft"} value={draft.name} onChange={event=>setPageDrafts(current=>({...current,[page.id]:{...draft,name:event.target.value}}))} className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2.5 text-sm disabled:bg-[var(--core-color-canvas)]"/></label><label className="text-xs font-medium text-[var(--core-color-text-secondary)]">CORE username<input disabled={!canManage||busy||page.status!=="draft"} value={draft.slug} onChange={event=>setPageDrafts(current=>({...current,[page.id]:{...draft,slug:normalizePageSlug(event.target.value)}}))} className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2.5 text-sm disabled:bg-[var(--core-color-canvas)]"/></label></div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-[var(--core-color-text-muted)]">core.crt.rw/{page.slug}</span>{canManage&&<div className="flex flex-wrap gap-2">{page.status==="draft"&&<><button type="button" disabled={busy} onClick={()=>void savePage(page)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-50">Save details</button><button type="button" disabled={busy} onClick={()=>setEditingPageId(page.id)} className="rounded-lg bg-[var(--core-color-accent)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Edit content</button><button type="button" disabled={busy} onClick={()=>void setPagePublished(page,true)} className="rounded-lg bg-[var(--core-color-accent)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Publish</button></>}{page.status==="published"&&<><a href={"/"+page.slug} target="_blank" rel="noreferrer" className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)]">View live</a><button type="button" disabled={busy} onClick={()=>void setPagePublished(page,false)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-warning-text)] disabled:opacity-50">Unpublish</button></>}<button type="button" disabled={busy||domainBusy} onClick={()=>void loadDomainSettings(page)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-50">Domains</button><button type="button" disabled={busy} onClick={()=>void loadPublicationHistory(page)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-50">Versions</button><button type="button" disabled={busy} onClick={()=>void archivePage(page)} className="rounded-lg px-3 py-2 text-xs font-semibold text-[var(--core-color-danger-text)] disabled:opacity-50">Archive</button></div>}</div>
          <p className="mt-3 border-t border-[var(--core-color-border-default)] pt-3 text-xs leading-5 text-[var(--core-color-text-muted)]">{page.status==="published"?"Visitors see the saved publication snapshot. Unpublish before changing its content.":"Draft content is private. Publish when the Page is ready to share."}</p>{historyPageId===page.id&&<div className="mt-4 rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] p-3"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-[var(--core-color-text-primary)]">Published versions</p><button type="button" onClick={()=>setHistoryPageId(null)} className="text-xs text-[var(--core-color-text-muted)]">Close</button></div>{(publicationHistory[page.id]||[]).length?<ul className="mt-3 space-y-2">{publicationHistory[page.id].map(item=><li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2"><span className="text-xs text-[var(--core-color-text-secondary)]">Version {item.page_version} · {new Date(item.published_at).toLocaleString()}{item.is_current?" · Live":""}</span><button type="button" disabled={busy||page.status==="archived"||page.status==="suspended"||Boolean(item.is_current)} onClick={()=>void restorePublication(page,item.id,item.page_version)} className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-1.5 text-xs font-semibold text-[var(--core-color-accent-hover)] disabled:opacity-40">Restore</button></li>)}</ul>:<p className="mt-3 text-xs text-[var(--core-color-text-muted)]">No published versions yet.</p>}</div>}
        {renderDomainPanel(page)}
        </article>;
      })}</div>:<div className="rounded-2xl border border-dashed border-[var(--core-color-border-default)] bg-white p-10 text-center"><h4 className="text-base font-semibold">No additional Pages yet</h4><p className="mt-2 text-sm text-[var(--core-color-text-muted)]">Create a Business, Personal, Portfolio, Booking, Landing or Organization Page above.</p></div>}
    </section>

    <section className="flex flex-col gap-3 rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><h3 className="font-semibold">Connect an existing website</h3><p className="mt-1 text-sm text-[var(--core-color-text-secondary)]">Bring external website enquiries, WordPress forms and other integrations into your CORE workspace.</p></div>
      <button type="button" onClick={onOpenIntegrations} className="shrink-0 rounded-xl border border-[var(--core-color-border-default)] px-4 py-3 text-sm font-semibold text-[var(--core-color-accent-hover)]">Open integrations</button>
    </section>
    {editingPageId&&(()=>{const page=pages.find(item=>item.id===editingPageId);return page?<Suspense fallback={<div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 text-sm text-white">Opening editor…</div>}><LazyPageEditor key={page.id} pageName={page.name} pageSlug={page.slug} initialContent={page.content_json || '{"schemaVersion":1,"sections":[]}' } initialSeoTitle={page.seo_title||""} initialSeoDescription={page.seo_description||""} saving={editorSaving} onSave={(content,seoTitle,seoDescription)=>void savePageContent(page,content,seoTitle,seoDescription)} onClose={()=>setEditingPageId(null)}/></Suspense>:null;})()}
  </div>;
}
