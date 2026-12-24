import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const landing = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
const header = readFileSync(new URL("../src/components/marketing-header.tsx", import.meta.url), "utf8");
const footer = readFileSync(new URL("../src/components/marketing-footer.tsx", import.meta.url), "utf8");
const navigation = readFileSync(new URL("../src/components/marketing-navigation.ts", import.meta.url), "utf8");
const statusHook = readFileSync(new URL("../src/hooks/use-public-system-status.ts", import.meta.url), "utf8");
const pricing = readFileSync(new URL("../src/components/pricing-plans.tsx", import.meta.url), "utf8");
const pricingRoute = readFileSync(new URL("../src/routes/pricing.tsx", import.meta.url), "utf8");
const resources = readFileSync(new URL("../src/routes/resources.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../src/routes/sitemap[.]xml.ts", import.meta.url), "utf8");

function luminance(hex: string) {
  const channels = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test("CORE home page explains its broader product value in concrete language", () => {
  assert.match(landing, /Bring the moving parts of work/);
  assert.match(landing, /CORE connects people, customers, projects and everyday operations/);
  assert.match(landing, /For individuals, growing teams and organizations/);
  assert.match(landing, /Customers and relationships/);
  assert.match(landing, /Projects and delivery/);
  assert.match(landing, /People and organization/);
  assert.match(landing, /Business visibility/);
  assert.match(landing, /Everyone should know where they fit/);
  assert.match(landing, /Create your workspace/);
  assert.ok(landing.includes("bg-[#071C17]"));
  assert.ok(landing.includes("text-[#6BE0B2]"));
  assert.ok(landing.includes("var(--core-color-text-primary)"));
  assert.ok(landing.includes("text-[var(--core-color-accent-hover)]"));
  assert.match(landing, /Bring people, projects, responsibilities and business operations into one connected workspace/);
});

test("Core landing page provides responsive product discovery and clear capability boundaries", () => {
  assert.match(header, /aria-label="Main navigation"/);
  assert.match(header, /aria-label="Mobile main navigation"/);
  assert.ok(navigation.includes('href: "/resources"'));
  assert.match(landing, /Does CORE process card payments\?/);
  assert.match(landing, /It does not certify tax invoices/);
});

test("landing page accent text meets WCAG AA contrast on light and dark surfaces", () => {
  assert.ok(styles.includes("--core-color-accent-hover: var(--core-emerald-hover)"));
  assert.ok(contrast("11563C", "FFFFFF") >= 4.5);
  assert.ok(contrast("11563C", "EAF3ED") >= 4.5);
  assert.ok(contrast("65C995", "101713") >= 4.5);
});

test("landing page primary CTAs use high-contrast semantic button tokens", () => {
  assert.match(landing, /fos-primary-button core-cta-button/);
  assert.match(styles, /\.core-cta-button\s*\{[\s\S]*background:\s*var\(--core-color-accent-hover\)[\s\S]*color:\s*var\(--core-color-text-inverse\)/);
  assert.match(styles, /\.core-cta-button:hover\s*\{[\s\S]*background:\s*var\(--core-color-text-primary\)/);
  assert.ok(contrast("11563C", "FFFFFF") >= 4.5);
  assert.ok(contrast("18231C", "FFFFFF") >= 4.5);
});

test("landing page presents all proposed packages with truthful purchase gates", () => {
  assert.match(landing, /<PricingPlans/);
  assert.match(pricing, /name: "Free"/);
  assert.match(pricing, /name: "Pro"/);
  assert.match(pricing, /name: "Enterprise"/);
  assert.match(pricing, /name: "Business"/);
  assert.match(pricing, /Ready · payment gateway connection pending/);
  assert.match(pricing, /Future package · proposed/);
  assert.match(pricing, /Live price will appear when the payment gateway is connected/);
  assert.match(pricing, /monthlyPlanEnabled/);
  assert.match(pricing, /Payment gateway connection pending/);
  assert.match(pricing, /Coming later/);
});

test("pricing region and billing selectors cover monthly and annual pricing", () => {
  assert.match(pricing, /aria-label="Pricing region"/);
  assert.match(pricing, /International/);
  assert.match(pricing, /Rwanda/);
  assert.match(pricing, /aria-label="Billing interval"/);
  assert.match(pricing, /Monthly/);
  assert.match(pricing, /Annual/);
  assert.match(pricing, /billed upfront/);
});

test("public account creation calls to action respect live registration readiness", () => {
  assert.match(statusHook, /accountRegistrationEnabled/);
  assert.match(statusHook, /accountHref: registrationEnabled/);
  for (const source of [landing, header, pricingRoute, resources]) {
    assert.match(source, /usePublicSystemStatus/);
    assert.doesNotMatch(source, /fetch\("\/api\/system\/status"/);
  }
  assert.match(resources, /href=\{accountHref\}/);
  assert.doesNotMatch(resources, /href="\/account\?mode=register"/);
});

test("landing page refresh does not animate or reset the browser's restored scroll position", () => {
  assert.match(styles, /scroll-behavior: auto/);
  assert.doesNotMatch(styles, /html \{ scroll-behavior: smooth;/);
});

test("desktop mega menus expose the shared product and solutions destinations", () => {
  assert.match(header, /aria-label="Main navigation"/);
  assert.match(header, /aria-controls=/);
  assert.match(header, /aria-current=/);
  assert.match(header, /registrationEnabled \? "Create workspace" : "Open CORE"/);
  assert.match(header, /productLinks/);
  assert.match(header, /solutionLinks/);
  assert.ok(navigation.includes('href: "/product/enquiries"'));
  assert.ok(navigation.includes('label: "Individuals"'));
  assert.match(header, /onKeyDown=/);
  assert.match(header, /onMouseEnter=/);
});

test("mobile navigation mirrors the shared product, solutions and primary destinations", () => {
  assert.match(header, /aria-label="Mobile main navigation"/);
  assert.match(header, /productLinks\.map/);
  assert.match(header, /solutionLinks\.map/);
  assert.match(header, /primaryLinks\.map/);
  assert.match(header, /setMobileOpen\(!mobileOpen\)/);
});

test("all public marketing pages use the same shared navigation component", () => {
  const routeFiles = ["index.tsx", "product.index.tsx", "solutions.index.tsx", "resources.tsx", "pricing.tsx", "about.tsx"];
  for (const file of routeFiles) {
    const source = readFileSync(new URL("../src/routes/" + file, import.meta.url), "utf8");
    assert.match(source, /import \{ MarketingHeader \} from "@\/components\/marketing-header";/);
    assert.match(source, /<MarketingHeader activePath=/);
  }
});

test("public positioning speaks to individuals, teams and organizations rather than one industry", () => {
  const publicSources = [
    landing,
    navigation,
    resources,
    readFileSync(new URL("../src/routes/product.index.tsx", import.meta.url), "utf8"),
    readFileSync(new URL("../src/routes/solutions.index.tsx", import.meta.url), "utf8"),
    readFileSync(new URL("../src/routes/solutions.creative-professionals.tsx", import.meta.url), "utf8"),
    readFileSync(new URL("../src/routes/solutions.creative-studios.tsx", import.meta.url), "utf8"),
    readFileSync(new URL("../src/routes/solutions.service-teams.tsx", import.meta.url), "utf8"),
  ];
  const visibleCopy = publicSources.join("\n");
  assert.match(visibleCopy, /Individuals/);
  assert.match(visibleCopy, /Growing teams/);
  assert.match(visibleCopy, /Organizations/);
  assert.doesNotMatch(visibleCopy, /photographers|videographers|creative professionals|creative studios|design and creative services/i);
});

test("every product and solution mega-menu destination has its own route page", () => {
  const routeFiles = [
    "product.enquiries.tsx",
    "product.workflow.tsx",
    "product.visibility.tsx",
    "solutions.creative-professionals.tsx",
    "solutions.creative-studios.tsx",
    "solutions.service-teams.tsx",
  ];
  for (const file of routeFiles) {
    const source = readFileSync(new URL("../src/routes/" + file, import.meta.url), "utf8");
    assert.match(source, /createFileRoute\(/);
    assert.match(source, /MarketingDetailPage/);
  }
  for (const href of [
    "/product/enquiries",
    "/product/workflow",
    "/product/visibility",
    "/solutions/creative-professionals",
    "/solutions/creative-studios",
    "/solutions/service-teams",
  ]) assert.ok(navigation.includes('href: "' + href + '"'));
});

test("every standalone menu page is discoverable in the public sitemap", () => {
  const sitemapEntries = navigation.slice(navigation.indexOf("export const publicSitemapEntries"));
  for (const href of [
    "/product/enquiries",
    "/product/workflow",
    "/product/visibility",
    "/solutions/creative-professionals",
    "/solutions/creative-studios",
    "/solutions/service-teams",
  ]) assert.ok(sitemapEntries.includes('href: "' + href + '"'));
  assert.match(sitemap, /publicSitemapEntries/);
});

test("marketing navigation and footer share one link registry", () => {
  assert.ok(header.includes('from "@/components/marketing-navigation"'));
  assert.match(footer, /footerLinkGroups/);
  assert.match(navigation, /footerLinkGroups/);
  assert.match(navigation, /publicSitemapEntries/);
});

test("public account readiness is fetched from one shared source", () => {
  assert.equal(statusHook.split('fetch("/api/system/status"').length - 1, 1);
  for (const source of [landing, header, pricingRoute, resources]) {
    assert.doesNotMatch(source, /fetch\("\/api\/system\/status"/);
  }
});

test("a page with sub-pages never hides them behind its own content", () => {
  const files = readdirSync(new URL("../src/routes/", import.meta.url)).filter((name) => name.endsWith(".tsx") && !name.startsWith("__"));
  for (const parent of files.map((name) => name.replace(/(\.lazy)?\.tsx$/, ""))) {
    if (!files.some((name) => name.startsWith(`${parent}.`) && !name.startsWith(`${parent}.lazy.`) && name !== `${parent}.tsx`)) continue;
    const source = readFileSync(new URL(`../src/routes/${parent}.tsx`, import.meta.url), "utf8");
    assert.match(source, /<Outlet/, `${parent}.tsx has sub-pages but does not show them; name it ${parent}.index.tsx`);
  }
});
