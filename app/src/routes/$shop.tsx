import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public-page";

export const Route = createFileRoute("/$shop")({
  head: ({ params }) => ({
    meta: [
      { title: params.shop + " — CORE" },
      { name: "description", content: "Discover this page, business or shop on CORE." },
    ],
  }),
  component: PublicShop,
});

function PublicShop() {
  const { shop } = Route.useParams();
  return <PublicPage slug={shop}/>;
}
