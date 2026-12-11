import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type StoreProduct = { id: number; name: string; description: string; category: string; kind: string; price: number; currency: string; };
// @ts-expect-error New file route is registered in routeTree.gen.ts during the build.
export const Route = createFileRoute("/store")({
  head: () => ({ meta: [{ title: "Storefront — Core" }, { name: "description", content: "Browse products published by this business." }] }),
  component: Storefront,
});
function Storefront() {
  const [storeName, setStoreName] = useState("Store");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const organizationId = new URLSearchParams(window.location.search).get("organizationId") || "";
    if (!organizationId) { setError("This storefront link is incomplete."); setLoading(false); return; }
    let active = true;
    fetch("/api/storefront?organizationId=" + encodeURIComponent(organizationId), { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "This storefront is unavailable.");
        if (!active) return;
        setStoreName(payload.store?.name || "Store");
        setProducts(Array.isArray(payload.products) ? payload.products : []);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "This storefront is unavailable."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const money = (amount: number, currency: string) => {
    try { return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount); }
    catch { return currency + " " + amount.toLocaleString(); }
  };
  return (
    <main className="min-h-dvh bg-[#F7F9FC] text-[#14233B]">
      <header className="border-b border-[#E6EBF2] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <a href="/" aria-label="Core home"><BrandLogo markSize={34} /></a>
          <span className="text-xs font-medium text-[#8491A4]">Storefront</span>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#4968E8]">OFFICIAL STORE</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-.045em] sm:text-5xl">{storeName}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[#62738B]">Products published by this business.</p>
        {loading ? <p className="mt-12 text-sm text-[#62738B]">Loading products…</p> :
          error ? <p role="alert" className="mt-12 rounded-xl border border-[#F0D5D5] bg-white p-5 text-sm text-[#9B4545]">{error}</p> :
          products.length ? <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => <article key={product.id} className="rounded-2xl border border-[#E4EAF2] bg-white p-6 shadow-[0_8px_30px_rgba(20,35,59,.04)]">
              <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#8491A4]">{product.category || product.kind}</p>
              <h2 className="mt-3 text-lg font-semibold tracking-[-.02em]">{product.name}</h2>
              {product.description && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#62738B]">{product.description}</p>}
              <p className="mt-6 text-lg font-semibold">{money(product.price, product.currency)}</p>
              <p className="mt-1 text-[11px] text-[#9AA5B5]">Purchasing is not available yet.</p>
            </article>)}
          </div> : <div className="mt-12 rounded-2xl border border-dashed border-[#D7E0EC] bg-white p-10 text-center">
            <h2 className="text-lg font-semibold">No products published yet</h2>
            <p className="mt-2 text-sm text-[#718096]">Check back when this business publishes its catalog.</p>
          </div>}
      </section>
      <footer className="border-t border-[#E6EBF2] bg-white px-5 py-7 text-center text-[11px] text-[#9AA5B5]">Storefront powered by Core</footer>
    </main>
  );
}
