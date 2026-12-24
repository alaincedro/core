import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  notFound,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { BrandLogo } from "../components/brand-logo";
import appMeta from "../app-meta.json";
import { getCurrentDomainPage } from "../lib/pages-domains.functions";

const CANVAS_COLOR = "#F7F8F6";

function buildHead() {
  return {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: CANVAS_COLOR },
      { title: appMeta.og_title },
      { name: "description", content: appMeta.og_description },
      { name: "author", content: "Core" },
      { property: "og:title", content: appMeta.og_title },
      { property: "og:description", content: appMeta.og_description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: appMeta.og_image_url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: appMeta.og_image_url },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&display=swap" },
      { rel: "icon", href: appMeta.favicon_url },
    ],
  };
}

function MessagePage({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="max-w-md text-center">
        <BrandLogo markSize={36} />
        <h1 className="mt-8 text-2xl">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">{body}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </main>
  );
}

function NotFoundComponent() {
  return (
    <MessagePage title="Page not found" body="This page doesn't exist or has moved.">
      <Link to="/" className="fos-primary-button">Go to the home page</Link>
    </MessagePage>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);

  return (
    <MessagePage title="This page didn't load" body="Something went wrong on our side. Your saved records are not affected.">
      <button type="button" className="fos-primary-button" onClick={() => { void router.invalidate(); reset(); }}>Try again</button>
      <a href="/" className="fos-secondary-button">Go to the home page</a>
    </MessagePage>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ location }) => {
    const customDomainPage = await getCurrentDomainPage();
    if (customDomainPage && location.pathname !== "/") throw notFound();
    return { customDomainPage };
  },
  head: buildHead,
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ colorScheme: "light", backgroundColor: CANVAS_COLOR }}>
      <head>
        <HeadContent />
      </head>
      <body>
        <div id="core-startup-screen" role="status" aria-label="Loading Core">
          <BrandLogo markSize={48} />
          <span className="core-startup-indicator" aria-hidden="true" />
        </div>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    const startupScreen = document.getElementById("core-startup-screen");
    if (!startupScreen) return;
    startupScreen.classList.add("is-ready");
    const timeout = window.setTimeout(() => startupScreen.remove(), 220);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
        console.error("Service worker registration failed", error);
      });
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
