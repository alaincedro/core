import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Guided Setup reads platform state only through the verified Black Admin session", () => {
  const code = source("../src/routes/api/guided-setup.ts");
  const platformGet = code.slice(code.indexOf('if (scope === "platform")'), code.indexOf("const user = await currentUser(request)"));
  assert.match(platformGet, /currentBlackUser\(request\)/);
  assert.match(platformGet, /user\.email_verified !== 1/);
  assert.match(platformGet, /owner_user_id=\?/);
});

test("Personal Guided Setup is scoped to the signed-in user and organization membership", () => {
  const code = source("../src/routes/api/guided-setup.ts");
  assert.match(code, /const user = await currentUser\(request\)/);
  assert.match(code, /organization_memberships WHERE organization_id=\? AND user_id=\?/);
  assert.match(code, /user_id=\? AND organization_id=\?/);
  assert.match(code, /You do not have access to this workspace/);
});

test("Guided Setup writes progress and its audit event in one version-checked batch", () => {
  const code = source("../src/routes/api/guided-setup.ts");
  assert.match(code, /if \(!sameOrigin\(request\)\)/);
  assert.match(code, /function validProgressState/);
  assert.match(code, /function deriveStatus/);
  assert.match(code, /function deriveEvent/);
  assert.match(code, /decisionsReset = decisionsChanged/);
  assert.match(code, /function questionIdsFor/);
  assert.match(code, /verifiedAccounts/);
  assert.match(code, /timeEntries: recordCount/);
  assert.match(code, /scopeChanges: recordCount/);
  assert.match(code, /payments: recordCount/);
  assert.match(code, /OPTIONAL_QUESTIONS/);
  assert.match(code, /answer !== "skipped" \|\| OPTIONAL_QUESTIONS/);
  assert.match(code, /database\.batch\(\[updateStatement, eventStatement\]\)/);
  assert.match(code, /WHERE changes\(\) > 0/);
  assert.match(code, /results\[0\]\?\.meta\?\.changes/);
});

test("Guided Setup does not trust client completion status or arbitrary decision events", () => {
  const code = source("../src/routes/api/guided-setup.ts");
  assert.match(code, /const status = deriveStatus\(body\.state, scope\)/);
  assert.match(code, /requestedType === expectedType/);
  assert.match(code, /recommendationKeys\(scope, answers\)/);
  assert.doesNotMatch(code, /body\.status/);
});

test("Guided Setup migration enforces isolated progress and scoped audit records", () => {
  const migration = source("../migrations/0021_guided_setup.sql");
  const route = source("../src/routes/api/guided-setup.ts");
  assert.match(migration, /PRIMARY KEY \(user_id, organization_id\)/);
  assert.match(migration, /owner_user_id TEXT PRIMARY KEY REFERENCES users\(id\)/);
  assert.match(migration, /scope = 'personal' AND organization_id IS NOT NULL/);
  assert.match(migration, /scope = 'platform' AND organization_id IS NULL/);
  assert.match(migration, /recommendation_approved/);
  assert.match(migration, /progress_version INTEGER NOT NULL/);
  assert.match(route, /progress_version,event_type/);
});

test("Guided Setup requires explicit recommendation decisions and does not apply them automatically", () => {
  const component = source("../src/components/guided-setup-panel.tsx");
  assert.match(component, /\["approved", "rejected", "deferred"\]/);
  assert.match(component, /Approval records your decision only/);
  assert.match(component, /changes are separately implemented and verified/);
  assert.match(component, /Recent setup decisions/);
  assert.match(component, /onClick=\{\(\) => onNavigate\(item\.target\)\}/);
  assert.match(component, /targetLabel/);
  assert.match(component, /function buildQuestions/);
  assert.match(component, /optional: true/);
  assert.match(component, /Skip for now/);
  assert.match(component, /decisions: \{\}, step: 0/);
});

test("Personal Onboarding is discoverable from the main workspace dashboard", () => {
  const workspace = source("../src/routes/app.lazy.tsx");
  const today = workspace.slice(workspace.indexOf('{section === "Today"'), workspace.indexOf('{section === "Leads"'));
  assert.match(today, /aria-label="Workspace setup and recommendations"/);
  assert.match(today, /Make CORE work around your business/);
  assert.match(today, /Open Personal Onboarding/);
  assert.match(today, /setSection\("More"\)/);
  assert.match(workspace, /<GuidedSetupPanel scope="personal" organizationId=\{activeOrganizationId\}/);
});

test("Personal Onboarding cannot show or save stale progress after a workspace switch", () => {
  const component = source("../src/components/guided-setup-panel.tsx");
  assert.match(component, /loadRequestRef = useRef\(0\)/);
  assert.match(component, /activeContextRef\.current !== requestContext/);
  assert.match(component, /activeContextRef\.current !== saveContext/);
  assert.match(component, /setProgress\(\{ answers: \{\}, decisions: \{\}, step: 0 \}\)/);
  assert.match(component, /return \(\) => \{ loadRequestRef\.current \+= 1; \}/);
});

test("Personal setup history returns the progress version shown in the decision timeline", () => {
  const code = source("../src/routes/api/guided-setup.ts");
  const personalEvents = code.slice(code.indexOf("scope='personal' AND actor_user_id"), code.indexOf("return json({", code.indexOf("scope='personal' AND actor_user_id")));
  assert.match(personalEvents, /progress_version AS progressVersion/);
  const component = source("../src/components/guided-setup-panel.tsx");
  assert.match(component, /event\.progressVersion/);
});
