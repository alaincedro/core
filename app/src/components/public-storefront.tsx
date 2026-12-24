import { useEffect, useMemo, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type Product = { id:number; name:string; description:string; category:string; kind:string; price:number; currency:string };
type ShopPayload = { store:{name:string;slug:string}; products:Product[] };
type OrderForm = { customerName:string; customerEmail:string; customerNote:string };
type PublicStorefrontProps = {
  shop?: string;
  organizationId?: string;
  sourceReady?: boolean;
  redirectLegacyToUsername?: boolean;
};

/**
 * The single public Storefront renderer. Username URLs are canonical; the
 * organization-ID input exists only for legacy links that predate usernames.
 */
export function PublicStorefront({
  shop,
  organizationId,
  sourceReady = true,
  redirectLegacyToUsername = false,
}: PublicStorefrontProps) {
  const [payload,setPayload] = useState<ShopPayload|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("All");
  const [forms,setForms] = useState<Record<number,OrderForm>>({});
  const [busy,setBusy] = useState<number|null>(null);
  const [messages,setMessages] = useState<Record<number,string>>({});

  useEffect(() => {
    if (!sourceReady) return;
    if (!shop && !organizationId) {
      setError("This storefront link is incomplete.");
      setLoading(false);
      return;
    }
    let active = true;
    const lookup = shop
      ? "shop=" + encodeURIComponent(shop)
      : "organizationId=" + encodeURIComponent(organizationId || "");
    fetch("/api/storefront?" + lookup,{cache:"no-store"})
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "This shop is unavailable.");
        if (!active) return;
        if (redirectLegacyToUsername && !shop && data.store?.slug) {
          window.location.replace("/" + data.store.slug);
          return;
        }
        setPayload(data);
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : "This shop is unavailable.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  },[shop,organizationId,sourceReady,redirectLegacyToUsername]);

  const categories = useMemo(
    () => ["All",...Array.from(new Set((payload?.products||[]).map(product=>product.category||product.kind).filter(Boolean)))],
    [payload],
  );
  const visible = useMemo(
    () => (payload?.products||[]).filter(product =>
      (category==="All"||(product.category||product.kind)===category) &&
      (product.name+" "+product.description+" "+product.category).toLowerCase().includes(query.toLowerCase()),
    ),
    [payload,category,query],
  );
  const money = (amount:number,currency:string) => {
    try { return new Intl.NumberFormat(undefined,{style:"currency",currency}).format(amount); }
    catch { return currency+" "+amount.toLocaleString(); }
  };

  async function order(product:Product) {
    const form=forms[product.id]||{customerName:"",customerEmail:"",customerNote:""};
    setBusy(product.id);
    setMessages(current=>({...current,[product.id]:""}));
    try {
      const source = shop ? {shop} : {organizationId};
      const response=await fetch("/api/storefront/orders",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...source,productId:product.id,...form}),
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Order request could not be submitted.");
      setMessages(current=>({...current,[product.id]:"Order request received. The shop will contact you to confirm payment and delivery."}));
      setForms(current=>({...current,[product.id]:{customerName:"",customerEmail:"",customerNote:""}}));
    } catch(reason) {
      setMessages(current=>({...current,[product.id]:reason instanceof Error?reason.message:"Order request could not be submitted."}));
    } finally { setBusy(null); }
  }

  return <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
    <header className="sticky top-0 z-20 border-b border-[var(--core-color-border-default)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="/" aria-label="CORE home"><BrandLogo markSize={30}/></a>
        <a href="/shops" className="text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">Find a shop</a>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-8 sm:pt-20">
      {loading ? <p className="text-sm text-[var(--core-color-text-muted)]">Opening shop…</p> :
        error ? <div role="alert" className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-8"><h1 className="text-2xl font-semibold">Shop unavailable</h1><p className="mt-2 text-sm text-[var(--core-color-text-muted)]">{error}</p></div> :
        payload && <>
          <div className="rounded-[2rem] bg-[var(--core-color-text-primary)] px-7 py-12 text-white sm:px-12 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[.22em] text-white/75">THE OFFICIAL SHOP</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-.055em] sm:text-6xl">{payload.store.name}</h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/75">Thoughtfully selected products, made easy to discover and order.</p>
            {payload.store.slug && <p className="mt-7 text-xs text-white/75">core.crt.rw/{payload.store.slug}</p>}
          </div>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">SHOP THE COLLECTION</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Explore products</h2></div>
            <label className="w-full sm:max-w-sm"><span className="sr-only">Search products</span><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search this shop…" className="w-full rounded-full border border-[var(--core-color-border-default)] bg-white px-5 py-3 text-sm outline-none focus:border-[var(--core-color-accent)]"/></label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Product categories">
            {categories.map(item=><button type="button" key={item} aria-pressed={category===item} onClick={()=>setCategory(item)} className={"rounded-full px-4 py-2 text-xs font-semibold "+(category===item?"bg-[var(--core-color-text-primary)] text-white":"border border-[var(--core-color-border-default)] bg-white text-[var(--core-color-text-secondary)]")}>{item}</button>)}
          </div>
          {visible.length ? <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map(product=><article key={product.id} className="overflow-hidden rounded-2xl border border-[var(--core-color-border-default)] bg-white shadow-[0_8px_28px_rgba(24,35,28,.04)]">
              <div className="flex aspect-[5/3] items-center justify-center bg-[var(--core-color-surface-muted)]"><span className="text-xs font-semibold uppercase tracking-[.2em] text-[var(--core-color-text-muted)]">{product.category||product.kind}</span></div>
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--core-color-text-muted)]">{product.kind}</p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight">{product.name}</h3>
                {product.description&&<p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-6 text-[var(--core-color-text-secondary)]">{product.description}</p>}
                <p className="mt-5 text-lg font-semibold">{money(product.price,product.currency)}</p>
                <details className="mt-5 border-t border-[var(--core-color-border-default)] pt-4">
                  <summary className="cursor-pointer list-none rounded-xl bg-[var(--core-color-text-primary)] px-4 py-3 text-center text-sm font-semibold text-white">Order this product</summary>
                  <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();void order(product);}}>
                    <input required maxLength={120} autoComplete="name" value={forms[product.id]?.customerName||""} onChange={event=>setForms(current=>({...current,[product.id]:{customerName:event.target.value,customerEmail:current[product.id]?.customerEmail||"",customerNote:current[product.id]?.customerNote||""}}))} placeholder="Your name" className="w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2.5 text-sm"/>
                    <input required type="email" maxLength={254} autoComplete="email" value={forms[product.id]?.customerEmail||""} onChange={event=>setForms(current=>({...current,[product.id]:{customerName:current[product.id]?.customerName||"",customerEmail:event.target.value,customerNote:current[product.id]?.customerNote||""}}))} placeholder="Email address" className="w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2.5 text-sm"/>
                    <textarea maxLength={500} value={forms[product.id]?.customerNote||""} onChange={event=>setForms(current=>({...current,[product.id]:{customerName:current[product.id]?.customerName||"",customerEmail:current[product.id]?.customerEmail||"",customerNote:event.target.value}}))} placeholder="Delivery details or note (optional)" rows={2} className="w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2.5 text-sm"/>
                    <button type="submit" disabled={busy===product.id} className="w-full rounded-lg bg-[var(--core-color-accent)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy===product.id?"Submitting…":"Submit order request"}</button>
                    {messages[product.id]&&<p role="status" className="text-xs leading-5 text-[var(--core-color-accent-hover)]">{messages[product.id]}</p>}
                    <p className="text-xs leading-4 text-[var(--core-color-text-muted)]">Payment and fulfilment are confirmed by the seller. No payment is taken on this page.</p>
                  </form>
                </details>
              </div>
            </article>)}
          </div> : <div className="mt-8 rounded-2xl border border-dashed border-[var(--core-color-border-default)] bg-white p-12 text-center"><h3 className="text-lg font-semibold">No matching products</h3><p className="mt-2 text-sm text-[var(--core-color-text-muted)]">Try another search or category.</p></div>}
        </>}
    </section>
    <footer className="mt-16 border-t border-[var(--core-color-border-default)] bg-white px-5 py-8 text-center text-xs text-[var(--core-color-text-muted)]">Securely powered by CORE · <a className="underline" href="/">Learn about CORE</a></footer>
  </main>;
}
