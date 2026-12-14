import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { resolveCustomDomainPage, type CustomDomainPage } from "@/lib/pages-domains.server";

const isPlatformHostname = (hostname: string) =>
  hostname === "core.crt.rw" ||
  hostname === "crt.rw" ||
  hostname.endsWith(".crt.rw") ||
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname.endsWith(".localhost") ||
  hostname.endsWith(".workers.dev") ||
  hostname.endsWith(".higgsfield.app") ||
  hostname.endsWith(".higgsfield-dev.app");

export const getCurrentDomainPage = createServerFn({ method: "GET" }).handler(async (): Promise<CustomDomainPage | null> => {
  const request = getRequest();
  const hostname = new URL(request.url).hostname.toLowerCase();
  if (isPlatformHostname(hostname)) return null;
  return (await resolveCustomDomainPage(hostname)) || { kind: "unavailable" };
});
