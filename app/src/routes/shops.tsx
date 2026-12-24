import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
type Shop = { name:string; slug:string; url:string };
export const Route = createFileRoute("/shops")({
  head: () => ({ meta: [{ title: "Find a shop — CORE" }, { name: "description", content: "Search independent shops and discover their CORE storefronts." }] }),
  component: ShopDirectory,
});
function ShopDirectory() {
  const [query,setQuery]=useState("");
  const [shops,setShops]=useState<Shop[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  async function search(value=query) {
    setLoading(true); setError("");
    try { const response=await fetch("/api/storefront/search?q="+encodeURIComponent(value),{cache:"no-store"}); const data=await response.json(); if(!response.ok) throw new Error(data.error||"Shops could not be searched."); setShops(Array.isArray(data.shops)?data.shops:[]); }
    catch(reason) {setError(reason instanceof Error?reason.message:"Shops could not be searched.");}
    finally {setLoading(false);}
  }
  useEffect(()=>{void search("");},[]);
  return <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
    <header className="border-b border-[var(--core-color-border-default)] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8"><a href="/" aria-label="CORE home"><BrandLogo markSize={30}/></a><a href="/" className="text-xs font-semibold text-[var(--core-color-text-secondary)] hover:text-[var(--core-color-text-primary)]">About CORE</a></div></header>
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-[var(--core-color-accent-hover)]">CORE SHOP DIRECTORY</p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-[-.035em] sm:text-6xl">Find your next favourite shop.</h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--core-color-text-secondary)]">Search by shop name or its memorable CORE username.</p>
      <form className="mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row" onSubmit={event=>{event.preventDefault();void search();}}>
        <input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search shop name or username…" maxLength={60} className="min-w-0 flex-1 rounded-xl border border-[var(--core-color-border-default)] bg-white px-5 py-4 text-sm outline-none focus:border-[var(--core-color-accent)]"/>
        <button className="rounded-xl bg-[var(--core-color-text-primary)] px-6 py-4 text-sm font-semibold text-white">Search shops</button>
      </form>
      <div className="mt-10 flex items-center justify-between"><h2 className="text-lg font-semibold">{query.trim()?"Search results":"Discover shops"}</h2><span className="text-xs text-[var(--core-color-text-muted)]">{shops.length} {shops.length===1?"shop":"shops"}</span></div>
      {error?<p role="alert" className="mt-5 rounded-xl border border-[var(--core-color-border-default)] bg-white p-5 text-sm text-[var(--core-color-danger-text)]">{error}</p>:loading?<p className="mt-5 text-sm text-[var(--core-color-text-muted)]">Finding shops…</p>:shops.length?<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shops.map(shop=><a key={shop.slug} href={shop.url} className="group rounded-2xl border border-[var(--core-color-border-default)] bg-white p-6 transition hover:-translate-y-0.5 hover:border-[var(--core-color-border-default)] hover:shadow-[0_12px_32px_rgba(24,35,28,.06)]"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--core-color-surface-muted)] text-lg font-semibold text-[var(--core-color-accent-hover)]">{shop.name.trim().charAt(0).toUpperCase()}</div><h3 className="mt-4 text-lg font-semibold">{shop.name}</h3><p className="mt-1 text-xs text-[var(--core-color-text-muted)]">core.crt.rw/{shop.slug}</p><span className="mt-5 inline-block text-xs font-semibold text-[var(--core-color-accent-hover)] group-hover:underline">Visit shop</span></a>)}</div>:<div className="mt-5 rounded-2xl border border-dashed border-[var(--core-color-border-default)] bg-white p-12 text-center"><h3 className="text-lg font-semibold">No shops found</h3><p className="mt-2 text-sm text-[var(--core-color-text-muted)]">Try a different shop name or username.</p></div>}
    </section>
    <footer className="border-t border-[var(--core-color-border-default)] bg-white px-5 py-8 text-center text-xs text-[var(--core-color-text-muted)]">Independent shops, powered by CORE.</footer>
  </main>;
}
