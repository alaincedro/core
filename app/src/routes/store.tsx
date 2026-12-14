import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PublicStorefront } from "@/components/public-storefront";

export const Route = createFileRoute("/store")({
  head: () => ({ meta: [{ title: "Storefront — CORE" }, { name: "description", content: "Browse products published by this business." }] }),
  component: LegacyStorefront,
});

/**
 * Backwards-compatible route for older links containing organizationId.
 * The shared renderer redirects to the memorable username URL when one exists.
 */
function LegacyStorefront() {
  const [organizationId,setOrganizationId] = useState<string | undefined>(undefined);
  const [sourceReady,setSourceReady] = useState(false);
  useEffect(() => {
    setOrganizationId(new URLSearchParams(window.location.search).get("organizationId") || "");
    setSourceReady(true);
  },[]);
  return <PublicStorefront organizationId={organizationId} sourceReady={sourceReady} redirectLegacyToUsername />;
}
