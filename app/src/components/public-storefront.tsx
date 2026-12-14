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

  return <main className="min-h-dvh bg-[#F7F7F4] text-[#171B18]">
    <header className="sticky top-0 z-20 border-b border-[#E8E8E2] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="/" aria-label="CORE home"><BrandLogo markSize={30}/></a>
        <a href="/shops" className="text-xs font-semibold text-[#526C57] hover:underline">Find a shop</a>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-8 sm:pt-20">
      {loading ? <p className="text-sm text-[#73766F]">Opening shop…</p> :
        error ? <div role="alert" className="rounded-2xl border border-[#E6D5D2] bg-white p-8"><h1 className="text-2xl font-semibold">Shop unavailable</h1><p className="mt-2 text-sm text-[#73766F]">{error}</p></div> :
        payload && <>
          <div className="rounded-[2rem] bg-[#17231D] px-7 py-12 text-white sm:px-12 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[.22em] text-[#B7C9B8]">THE OFFICIAL SHOP</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-.055em] sm:text-6xl">{payload.store.name}</h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#D0D8D0]">Thoughtfully selected products, made easy to discover and order.</p>
            {payload.store.slug && <p className="mt-7 text-xs text-[#B7C9B8]">core.crt.rw/{payload.store.slug}</p>}
          </div>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#66806B]">SHOP THE COLLECTION</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Explore products</h2></div>
            <label className="w-full sm:max-w-sm"><span className="sr-only">Search products</span><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search this shop…" className="w-full rounded-full border border-[#DADDD5] bg-white px-5 py-3 text-sm outline-none focus:border-[#536B58]"/></label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Product categories">
            {categories.map(item=><button type="button" key={item} aria-pressed={category===item} onClick={()=>setCategory(item)} className={"rounded-full px-4 py-2 text-xs font-semibold "+(category===item?"bg-[#17231D] text-white":"border border-[#DADDD5] bg-white text-[#4C554D]")}>{item}</button>)}
          </div>
          {visible.length ? <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map(product=><article key={product.id} className="overflow-hidden rounded-2xl border border-[#E6E8E1] bg-white shadow-[0_8px_28px_rgba(24,35,28,.04)]">
              <div className="flex aspect-[5/3] items-center justify-center bg-[#EEF0E9]"><span className="text-xs font-semibold uppercase tracking-[.2em] text-[#889187]">{product.category||product.kind}</span></div>
              <div className="p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#7A887A]">{product.kind}</p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight">{product.name}</h3>
                {product.description&&<p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-6 text-[#69736A]">{product.description}</p>}
                <p className="mt-5 text-lg font-semibold">{money(product.price,product.currency)}</p>
                <details className="mt-5 border-t border-[#ECEEE8] pt-4">
                  <summary className="cursor-pointer list-none rounded-xl bg-[#17231D] px-4 py-3 text-center text-sm font-semibold text-white">Order this product</summary>
                  <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();void order(product);}}>
                    <input required maxLength={120} autoComplete="name" value={forms[product.id]?.customerName||""} onChange={event=>setForms(current=>({...current,[product.id]:{customerName:event.target.value,customerEmail:current[product.id]?.customerEmail||"",customerNote:current[product.id]?.customerNote||""}}))} placeholder="Your name" className="w-full rounded-lg border border-[#DADDD5] px-3 py-2.5 text-sm"/>
                    <input required type="email" maxLength={254} autoComplete="email" value={forms[product.id]?.customerEmail||""} onChange={event=>setForms(current=>({...current,[product.id]:{customerName:current[product.id]?.customerName||"",customerEmail:event.target.value,customerNote:current[product.id]?.customerNote||""}}))} placeholder="Email address" className="w-full rounded-lg border border-[#DADDD5] px-3 py-2.5 text-sm"/>
                    <textarea maxLength={500} value={forms[product.id]?.customerNote||""} onChange={event=>setForms(current=>({...current,[product.id]:{customerName:current[product.id]?.customerName||"",customerEmail:current[product.id]?.customerEmail||"",customerNote:event.target.value}}))} placeholder="Delivery details or note (optional)" rows={2} className="w-full rounded-lg border border-[#DADDD5] px-3 py-2.5 text-sm"/>
                    <button type="submit" disabled={busy===product.id} className="w-full rounded-lg bg-[#526C57] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy===product.id?"Submitting…":"Submit order request"}</button>
                    {messages[product.id]&&<p role="status" className="text-xs leading-5 text-[#526C57]">{messages[product.id]}</p>}
                    <p className="text-[10px] leading-4 text-[#858C83]">Payment and fulfilment are confirmed by the seller. No payment is taken on this page.</p>
                  </form>
                </details>
              </div>
            </article>)}
          </div> : <div className="mt-8 rounded-2xl border border-dashed border-[#DADDD5] bg-white p-12 text-center"><h3 className="text-lg font-semibold">No matching products</h3><p className="mt-2 text-sm text-[#73766F]">Try another search or category.</p></div>}
        </>}
    </section>
    <footer className="mt-16 border-t border-[#E8E8E2] bg-white px-5 py-8 text-center text-xs text-[#858C83]">Securely powered by CORE · <a className="underline" href="/">Learn about CORE</a></footer>
  </main>;
}
