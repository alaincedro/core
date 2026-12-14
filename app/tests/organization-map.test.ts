import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildOrganizationMapTools, buildOrganizationWorkflows } from "../src/lib/organization-map.ts";

test("Organization Map reflects the current owner, admin and member compatibility policy", () => {
  const owner = buildOrganizationMapTools("owner");
  const admin = buildOrganizationMapTools("admin");
  const member = buildOrganizationMapTools("member");

  const find = (tools: ReturnType<typeof buildOrganizationMapTools>, id: string) => {
    const tool = tools.find((item) => item.id === id);
    assert.ok(tool, `Missing Organization Map tool: ${id}`);
    return tool;
  };

  assert.equal(find(owner, "payments").access, "available");
  assert.equal(find(owner, "payments").actions.find((action) => action.id === "payments.activate")?.allowed, true);

  assert.equal(find(admin, "payments").access, "limited");
  assert.equal(find(admin, "payments").actions.find((action) => action.id === "payments.activate")?.allowed, false);
  assert.equal(find(admin, "organization").actions.find((action) => action.id === "members.grant_admin")?.allowed, false);

  assert.equal(find(member, "crm").access, "available");
  assert.equal(find(member, "commerce").access, "limited");
  assert.equal(find(member, "commerce").actions.find((action) => action.id === "shop.unpublish")?.allowed, false);
  assert.equal(find(member, "pages").actions.find((action) => action.id === "pages.manage")?.allowed, false);
  assert.equal(find(member, "website").actions.find((action) => action.id === "website.connections.manage")?.allowed, false);
});

test("domain read capabilities control tool visibility independently", () => {
  const financeOnly = new Set(["finance.read", "finance.write"]);
  const can = (capability: string) => financeOnly.has(capability);
  const tools = buildOrganizationMapTools("member", can);
  const find = (id: string) => {
    const tool = tools.find((item) => item.id === id);
    assert.ok(tool, `Missing Organization Map tool: ${id}`);
    return tool;
  };
  assert.equal(find("finance").canOpen, true);
  assert.equal(find("finance").access, "available");
  assert.equal(find("delivery").canOpen, false);
  assert.equal(find("crm").canOpen, false);
  assert.equal(find("commerce").canOpen, false);

  const workflows = buildOrganizationWorkflows("member", can);
  assert.equal(workflows.find((item) => item.id === "client-to-project")?.canStart, false);
  assert.equal(workflows.find((item) => item.id === "configure-payments")?.canStart, false);
});

test("Unknown roles fail closed across every Organization Map tool", () => {
  const tools = buildOrganizationMapTools("unknown-role");
  assert.ok(tools.length > 0);
  assert.ok(tools.every((tool) => tool.access === "request" && !tool.canOpen));
  assert.ok(tools.every((tool) => tool.actions.every((action) => !action.allowed)));
});

test("Organization Map API is membership-scoped and returns only safe connection metadata", () => {
  const route = readFileSync(new URL("../src/routes/api/organization-map.ts", import.meta.url), "utf8");
  assert.ok(route.includes("requireOrganizationAccess"));
  assert.ok(route.includes("organization.read"));
  assert.ok(route.includes("WHERE m.user_id=? AND m.organization_id!=?"));
  assert.ok(route.includes("WHERE m.organization_id=?"));
  assert.ok(route.includes("website_forms WHERE organization_id=?"));
  assert.ok(route.includes("page_domains WHERE organization_id=?"));
  assert.ok(route.includes("commerce_payment_connections WHERE organization_id=?"));
  assert.ok(!route.includes("token_hash"));
  assert.ok(!route.includes("verification_token"));
  assert.ok(!route.includes("encrypted_secret_key"));
  assert.ok(!route.includes("webhook_hash_iv"));
});

test("My Access is presented as a read-only explanation of the enforced role policy", () => {
  const component = readFileSync(new URL("../src/components/organization-map.tsx", import.meta.url), "utf8");
  assert.ok(component.includes("This is a clear explanation of the current owner/admin/member policy, not a custom permission editor."));
  assert.ok(component.includes("Access is always checked again by the server"));
  assert.ok(component.includes("Structure"));
  assert.ok(component.includes("Work"));
  assert.ok(component.includes("Systems"));
  assert.ok(component.includes("My Access"));
  const navigation = readFileSync(new URL("../src/lib/workspace-navigation.ts", import.meta.url), "utf8");
  assert.ok(navigation.includes('"Organization Map"'));
  const legacy = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  assert.ok(legacy.includes("WORKSPACE_RESTORE_REQUIRED"));
  assert.ok(legacy.includes("}, 410)"));
});


test("Organization Map can switch to another organization without merging its workspace", () => {
  const component = readFileSync(new URL("../src/components/organization-map.tsx", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(component.includes("onSwitchOrganization(item.id)"));
  assert.ok(component.includes("Switch workspace"));
  assert.ok(component.includes("These remain separate organizations"));
  assert.ok(app.includes("onSwitchOrganization={switchOrganization}"));
  assert.ok(app.includes("function switchOrganization(organizationId: string)"));
});



test("TEST/DEMO role scenarios receive deterministic work paths without granting extra access", () => {
  const scenarios = [
    { label: "TEST/DEMO Owner account", role: "owner" },
    { label: "TEST/DEMO Admin account", role: "admin" },
    { label: "TEST/DEMO Member account", role: "member" },
  ] as const;
  const get = (role: string, id: string) => {
    const workflow = buildOrganizationWorkflows(role).find((item) => item.id === id);
    assert.ok(workflow, `Missing workflow ${id}`);
    return workflow;
  };

  for (const scenario of scenarios) {
    assert.ok(scenario.label.startsWith("TEST/DEMO"));
    assert.ok(buildOrganizationWorkflows(scenario.role).length >= 5);
    assert.ok(buildOrganizationWorkflows(scenario.role).every((workflow) => workflow.steps.length > 0));
  }

  assert.equal(get("owner", "publish-page").access, "available");
  assert.equal(get("owner", "configure-payments").access, "available");
  assert.equal(get("admin", "manage-team").access, "limited");
  assert.equal(get("member", "client-to-project").access, "available");
  assert.equal(get("member", "website-enquiry").access, "limited");
  assert.equal(get("member", "publish-page").access, "request");
  assert.equal(get("member", "configure-payments").canStart, false);
  assert.ok(get("member", "website-enquiry").steps.some((step) => !step.allowed));
});

test("unknown role cannot start any Organization Map work path", () => {
  const workflows = buildOrganizationWorkflows("unknown-role");
  assert.ok(workflows.length > 0);
  assert.ok(workflows.every((workflow) => workflow.access === "request" && !workflow.canStart));
  assert.ok(workflows.every((workflow) => workflow.steps.every((step) => !step.allowed)));
});

test("Organization Map API returns role-filtered workflows", () => {
  const route = readFileSync(new URL("../src/routes/api/organization-map.ts", import.meta.url), "utf8");
  assert.ok(route.includes("buildOrganizationWorkflows(role)"));
});
