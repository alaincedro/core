import { createFileRoute } from "@tanstack/react-router";
import { PublicStorefront } from "@/components/public-storefront";

export const Route = createFileRoute("/$shop")({
  head: ({ params }) => ({ meta: [{ title: params.shop + " — Shop on CORE" }, { name: "description", content: "Explore products and shop directly from this CORE store." }] }),
  component: PublicShop,
});

function PublicShop() {
  const { shop } = Route.useParams();
  return <PublicStorefront shop={shop} />;
}
