import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const landing = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
const header = readFileSync(new URL("../src/components/marketing-header.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

function luminance(hex: string) {
  const channels = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test("Core landing page explains its value in concrete customer language", () => {
  assert.match(landing, /Run your work/);
  assert.match(landing, /Not around it/);
  assert.match(landing, /customer conversation to the proposal, project, tasks and business records/);
  assert.match(landing, /Create your workspace/);
  assert.ok(landing.includes("var(--core-color-accent)"));
  assert.ok(landing.includes("var(--core-color-text-primary)"));
  assert.equal(landing.split("text-[var(--core-color-accent)]").length - 1, 1);
  assert.ok(landing.includes("text-[var(--core-color-accent-hover)]"));
  assert.match(landing, /From first conversation/);
});

test("Core landing page provides responsive product discovery and clear capability boundaries", () => {
  assert.match(header, /aria-label="Main navigation"/);
  assert.match(header, /aria-label="Mobile main navigation"/);
  assert.match(landing, /href="\/resources"/);
  assert.match(landing, /Does Core process card payments\?/);
  assert.match(landing, /They do not certify a tax invoice/);
});

test("landing page accent text meets WCAG AA contrast on light and dark surfaces", () => {
  assert.ok(styles.includes("--core-color-accent-hover: #047857"));
  assert.ok(contrast("047857", "FFFFFF") >= 4.5);
  assert.ok(contrast("047857", "E6F4EF") >= 4.5);
  assert.ok(contrast("059669", "090A0C") >= 4.5);
});

test("landing page primary CTAs use high-contrast semantic button tokens", () => {
  assert.match(landing, /fos-primary-button core-cta-button/);
  assert.match(styles, /\.core-cta-button\s*\{[\s\S]*background:\s*var\(--core-color-accent-hover\)[\s\S]*color:\s*var\(--core-color-text-inverse\)/);
  assert.match(styles, /\.core-cta-button:hover\s*\{[\s\S]*background:\s*var\(--core-color-text-primary\)/);
  assert.ok(contrast("047857", "FFFFFF") >= 4.5);
  assert.ok(contrast("090A0C", "FFFFFF") >= 4.5);
});


test("public pricing only advertises the current Free and Pro model with truthful checkout gates", () => {
  assert.match(landing, /id="pricing"/);
  assert.match(landing, /Always free/);
  assert.match(landing, /A paid plan is being prepared/);
  assert.match(landing, /Not yet available/);
  assert.match(landing, /paid checkout is not enabled yet/i);
  assert.match(landing, /More ways to work together are planned/);
});

test("future organization packages are clearly marked as roadmap previews, not purchasable plans", () => {
  assert.match(landing, /More ways to work together are planned/);
  assert.match(landing, /These are roadmap previews, not available subscriptions/);
  assert.match(landing, />Enterprise<\/h4>/);
  assert.match(landing, />Business<\/h4>/);
  assert.match(landing, /No future package is available to purchase today/);
});


test("public account creation calls to action respect live registration readiness", () => {
  assert.match(landing, /accountRegistrationEnabled/);
  assert.match(landing, /registrationEnabled \? "\/account\?mode=register" : "\/account"/);
  assert.doesNotMatch(landing, /href="\/account\?mode=register"/);
});

test("primary landing page CTAs use sign-in wording when public registration is unavailable", () => {
  assert.match(landing, /const accountActionLabel = registrationEnabled \? "Create your workspace" : "Sign in to Core"/);
  assert.match(landing, /registrationEnabled \? "Create workspace" : "Sign in"/);
  assert.match(landing, /href=\{accountActionHref\}[\s\S]*?\{accountActionLabel\}/);
});


test("landing page refresh does not animate or reset the browser's restored scroll position", () => {
  assert.match(styles, /html \{ scroll-behavior: auto;/);
  assert.doesNotMatch(styles, /html \{ scroll-behavior: smooth;/);
});


test("desktop mega menus expose the shared product and solutions destinations", () => {
  assert.match(header, /aria-label="Main navigation"/);
  assert.match(header, /aria-controls=\{\`core-\$\{menu\}-menu\`\}/);
  assert.match(header, /productLinks/);
  assert.match(header, /solutionLinks/);
  assert.match(header, /href: "\/product#enquiries"/);
  assert.match(header, /href: "\/solutions#creative-professionals"/);
  assert.match(header, /onKeyDown=\{\(event\) => \{ if \(event\.key === "Escape"\) closeMenus\(\); \}\}/);
  assert.match(header, /onMouseEnter=\{\(\) => setActiveMenu\(menu\)\}/);
});

test("mobile navigation mirrors the shared product, solutions and primary destinations", () => {
  assert.match(header, /aria-label="Mobile main navigation"/);
  assert.match(header, /productLinks\.map/);
  assert.match(header, /solutionLinks\.map/);
  assert.match(header, /primaryLinks\.map/);
  assert.match(header, /setMobileOpen\(!mobileOpen\)/);
});

test("all public marketing pages use the same shared navigation component", () => {
  const routeFiles = ["index.tsx", "product.tsx", "solutions.tsx", "resources.tsx", "pricing.tsx", "about.tsx"];
  for (const file of routeFiles) {
    const source = readFileSync(new URL(`../src/routes/${file}`, import.meta.url), "utf8");
    assert.match(source, /import \{ MarketingHeader \} from "@\/components\/marketing-header";/);
    assert.match(source, /<MarketingHeader activePath=/);
  }
});

