export type MarketingLink = {
  label: string;
  href: string;
  description?: string;
};

export const productLinks: MarketingLink[] = [
  { label: "Overview", href: "/product", description: "See how CORE connects the work." },
  { label: "Enquiries and clients", href: "/product/enquiries", description: "Keep relationships and follow-ups together." },
  { label: "Proposals and projects", href: "/product/workflow", description: "Move from agreement to delivery." },
  { label: "Business visibility", href: "/product/visibility", description: "Keep costs, records and next actions in view." },
];

export const solutionLinks: MarketingLink[] = [
  { label: "Individuals", href: "/solutions/creative-professionals", description: "Organize your work, commitments and priorities." },
  { label: "Growing teams", href: "/solutions/creative-studios", description: "Coordinate people, projects and shared responsibilities." },
  { label: "Organizations", href: "/solutions/service-teams", description: "Connect structure, access and operations." },
  { label: "All solutions", href: "/solutions", description: "Explore how different people and organizations use CORE." },
];

export const primaryLinks: MarketingLink[] = [
  { label: "Resources", href: "/resources" },
  { label: "Company", href: "/about" },
  { label: "Pricing", href: "/pricing" },
];

export const footerLinkGroups: { title: string; links: MarketingLink[] }[] = [
  { title: "Product", links: productLinks },
  { title: "Solutions", links: solutionLinks },
  { title: "Explore", links: primaryLinks },
  { title: "Workspace", links: [{ label: "Sign in", href: "/account" }] },
];

export const publicSitemapEntries = [
  { href: "/", changefreq: "weekly", priority: "1.0" },
  { href: "/app", changefreq: "weekly", priority: "0.8" },
  { href: "/resources", changefreq: "monthly", priority: "0.7" },
  { href: "/about", changefreq: "monthly", priority: "0.6" },
  { href: "/product", changefreq: "monthly", priority: "0.8" },
  { href: "/solutions", changefreq: "monthly", priority: "0.8" },
  { href: "/pricing", changefreq: "monthly", priority: "0.9" },
  { href: "/product/enquiries", changefreq: "monthly", priority: "0.7" },
  { href: "/product/workflow", changefreq: "monthly", priority: "0.7" },
  { href: "/product/visibility", changefreq: "monthly", priority: "0.7" },
  { href: "/solutions/creative-professionals", changefreq: "monthly", priority: "0.7" },
  { href: "/solutions/creative-studios", changefreq: "monthly", priority: "0.7" },
  { href: "/solutions/service-teams", changefreq: "monthly", priority: "0.7" },
] as const;
