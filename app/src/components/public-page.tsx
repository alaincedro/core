import { useEffect, useState } from "react";
import { PageContentRenderer } from "@/components/page-content-renderer";
import { PublicStorefront } from "@/components/public-storefront";
import type { PageContent } from "@/lib/pages-content";
import { BrandLogo } from "@/components/brand-logo";
import type { CustomDomainPage } from "@/lib/pages-domains.server";

type PublicPageData = {
  name: string;
  slug: string;
  pageType: string;
  seoTitle: string;
  seoDescription: string;
  content: PageContent;
};
type PublicPageResponse =
  | { kind: "store"; canonicalUrl?: string | null }
  | { kind: "page"; page: PublicPageData; canonicalUrl?: string | null };


export function CustomDomainPageView({ result }: { result: Exclude<CustomDomainPage, null> }) {
  useEffect(() => {
    if (result.kind === "page") {
      document.title = result.page.seoTitle || result.page.name;
      const descriptionText = result.page.seoDescription || result.page.name;
      let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!description) {
        description = document.createElement("meta");
        description.name = "description";
        document.head.appendChild(description);
      }
      description.content = descriptionText;
    } else if (result.kind === "store") {
      document.title = result.name;
    }
  }, [result]);

  if (result.kind === "store") return <PublicStorefront shop={result.slug}/>;
  if (result.kind === "pending") return <main className="grid min-h-dvh place-items-center bg-[var(--core-color-canvas)] px-5 text-center text-[var(--core-color-text-primary)]">
    <section className="max-w-md"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">CORE PAGES</p><h1 className="mt-4 text-3xl font-semibold tracking-tight">Your domain is being connected.</h1><p className="mt-3 text-sm leading-6 text-[var(--core-color-text-muted)]">Domain ownership and its secure connection are still being verified. Check back shortly.</p></section>
  </main>;
  if (result.kind === "unavailable") return <main className="grid min-h-dvh place-items-center bg-[var(--core-color-canvas)] px-5 text-center text-[var(--core-color-text-primary)]">
    <section className="max-w-md"><h1 className="text-3xl font-semibold tracking-tight">This Page is not available.</h1><p className="mt-3 text-sm leading-6 text-[var(--core-color-text-muted)]">The owner may have unpublished this Page or disconnected its domain.</p></section>
  </main>;
  return <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-12">
      <PageContentRenderer content={result.page.content}/>
      <footer className="border-t border-[var(--core-color-border-default)] py-7 text-center text-xs text-[var(--core-color-text-muted)]">Powered by CORE</footer>
    </div>
  </main>;
}

export function PublicPage({ slug }: { slug: string }) {
  const [result, setResult] = useState<PublicPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setUnavailable(false);
    setResult(null);
    fetch("/api/pages/public?slug=" + encodeURIComponent(slug), { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error("unavailable");
        if (active) setResult(data as PublicPageResponse);
      })
      .catch(() => {
        if (active) setUnavailable(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!result) return;
    if (result.canonicalUrl) {
      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = result.canonicalUrl;
    }
    if (result.kind !== "page") return;
    document.title = result.page.seoTitle || result.page.name + " — CORE";
    const descriptionText = result.page.seoDescription || result.page.name + " on CORE.";
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.appendChild(description);
    }
    description.content = descriptionText;
    const setSocialMeta = (property:string,content:string) => {
      let meta = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("property",property);
        document.head.appendChild(meta);
      }
      meta.content = content;
    };
    setSocialMeta("og:title",result.page.seoTitle||result.page.name+" — CORE");
    setSocialMeta("og:description",descriptionText);
  }, [result]);

  if (result?.kind === "store") return <PublicStorefront shop={slug} />;

  return <main className="min-h-dvh bg-[var(--core-color-canvas)] text-[var(--core-color-text-primary)]">
    <header className="border-b border-[var(--core-color-border-default)] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="/" aria-label="CORE home"><BrandLogo markSize={30}/></a>
        <a href="/shops" className="text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">Discover CORE</a>
      </div>
    </header>
    {loading ? <div className="mx-auto max-w-5xl px-5 py-20 text-sm text-[var(--core-color-text-muted)]">Loading Page…</div> :
      unavailable || !result || result.kind !== "page" ? <section className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">CORE PAGES</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">This Page is not available.</h1>
        <p className="mt-3 text-sm text-[var(--core-color-text-muted)]">The address may be incorrect, or the owner may not have published this Page.</p>
        <a href="/" className="mt-7 inline-flex rounded-full bg-[var(--core-color-text-primary)] px-5 py-3 text-sm font-semibold text-white">Explore CORE</a>
      </section> : <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-12">
        <PageContentRenderer content={result.page.content}/>
        <footer className="border-t border-[var(--core-color-border-default)] py-7 text-center text-xs text-[var(--core-color-text-muted)]">Powered by CORE</footer>
      </main>}
  </main>;
}
