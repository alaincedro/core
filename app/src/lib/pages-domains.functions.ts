import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { resolveCustomDomainPage } from "@/lib/pages-domains.server";

export const getCurrentDomainPage = createServerFn({ method: "GET" }).handler(async () => {
  const request = getRequest();
  const hostname = new URL(request.url).hostname.toLowerCase();
  return resolveCustomDomainPage(hostname);
});
