import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workspaceRoute = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
const accounts = readFileSync(new URL("../src/lib/accounts.server.ts", import.meta.url), "utf8");

const getHandler = workspaceRoute.slice(
  workspaceRoute.indexOf("GET: async"),
  workspaceRoute.indexOf("PUT: async"),
);

test("workspace GET joins verified session and personal workspace in one D1 query", () => {
  assert.match(getHandler, /JOIN users u ON u\.id=s\.user_id/);
  assert.match(getHandler, /LEFT JOIN workspaces w ON w\.user_id=u\.id/);
  assert.match(getHandler, /u\.email_verified=1/);
  assert.match(getHandler, /s\.expires_at>\?/);
  assert.doesNotMatch(getHandler, /currentUser\(/);
});

test("team workspace GET joins session, membership and workspace in one D1 query", () => {
  assert.match(getHandler, /LEFT JOIN organization_memberships m/);
  assert.match(getHandler, /LEFT JOIN organization_workspaces w ON w\.organization_id=m\.organization_id/);
  assert.match(getHandler, /member_user_id/);
  assert.match(getHandler, /member_role/);
  assert.ok(workspaceRoute.includes('hasOrganizationCapability(row.member_role, "workspace.read")'));
  assert.match(getHandler, /You do not have access to this organization/);
});

test("workspace GET preserves the existing session cookie parser", () => {
  assert.match(accounts, /export function sessionToken\(request: Request\)/);
  assert.match(accounts, /return readSessionCookie\(request\)/);
});


test("workspace GET uses the same subscription-backed plan as authenticated account routes", () => {
  assert.ok(workspaceRoute.includes('import { EFFECTIVE_PLAN_SQL } from "@/lib/plan-entitlements";'));
  assert.ok(workspaceRoute.includes('import { getWorkspaceCapacityCheck, workspaceCapacityError } from "@/lib/organization-workspace-capacity.server";'));
  assert.equal((getHandler.match(/\$\{EFFECTIVE_PLAN_SQL\} AS plan/g) || []).length, 2);
  assert.doesNotMatch(getHandler, /u\.id AS user_id, u\.email, u\.plan,/);
  assert.match(getHandler, /u\.plan!='demo'/);
});

test("organization autosave sends only changed workspace keys through the mutation endpoint", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const start = app.indexOf("if (!ready || !cloudReady || !account || !networkOnline || cloudConflict) return;");
  const end = app.indexOf("  }, [", start);
  assert.ok(start >= 0 && end > start);
  const autosave = app.slice(start, end);
  assert.match(autosave, /diffWorkspaceMutation\(baseline, snapshot\)/);
  assert.match(autosave, /fetch\("\/api\/workspace\/mutations"/);
  assert.doesNotMatch(autosave, /fetch\("\/api\/workspace"/);
  assert.match(app, /workspaceBaselineRef\.current = cloud\.data/);
  assert.match(app, /workspaceBaselineRef\.current = \{ \.\.\.baseline, \.\.\.changes \}/);
});

test("full organization workspace replacement uses explicit restore for migration and conflict recovery", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(app, /fetch\("\/api\/workspace\/restore", \{\s*method: "POST"/);
  assert.match(app, /restoreReason: "device-migration"/);
  assert.match(app, /restoreReason: "conflict-resolution"/);
  assert.doesNotMatch(app, /fetch\("\/api\/workspace", \{\s*method: "PUT"/);
});


test("signed-in workspaces never hydrate a private local snapshot before server authorization", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(app, /const raw = account \? null : localStorage\.getItem\(workspaceKey\)/);
  assert.match(app, /connectCloud\(\) may restore a local copy only after a fresh response/);
  assert.match(app, /if \(cloud\.access\?\.complete !== true\) \{/);
  assert.match(app, /Full restore requires all workspace areas/);
});

test("an open organization workspace periodically revalidates access and hides stale data when permissions change", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(app, /workspaceAccessSignatureRef = useRef<string \| null>\(null\)/);
  assert.match(app, /setInterval\(\(\) => \{ void revalidate\(\); \}, 30_000\)/);
  assert.match(app, /addEventListener\("focus", revalidate\)/);
  assert.match(app, /addEventListener\("visibilitychange", revalidate\)/);
  assert.match(app, /response.status === 401 \|\| response.status === 403/);
  assert.match(app, /clearWorkspaceView\(\);\s*setCloudReady\(false\);\s*setCloudStatus\("Organization access changed/);
  assert.match(app, /nextSignature !== currentSignature/);
  assert.match(app, /setConnectionRetryNonce\(\(value\) => value \+ 1\)/);
});
