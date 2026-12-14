import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  ORGANIZATION_CAPABILITIES,
  ORGANIZATION_ROLE_CAPABILITIES,
  canManageOrganizationMember,
  hasOrganizationCapability,
  hasFullOrganizationWorkspaceReadAccess,
  isOrganizationCapability,
  isOrganizationRole,
} from "../src/lib/organization-capabilities.ts";

test("all defined capabilities have an explicit owner policy", () => {
  for (const capability of ORGANIZATION_CAPABILITIES) {
    const expected = !capability.startsWith("network.");
    assert.equal(hasOrganizationCapability("owner", capability), expected, capability);
  }
  assert.equal(ORGANIZATION_ROLE_CAPABILITIES.owner.includes("workspace.write"), true);
});

test("member compatibility preserves existing shared workspace and ordinary collaboration behavior", () => {
  for (const capability of [
    "organization.read",
    "members.read",
    "workspace.read",
    "crm.read",
    "delivery.read",
    "finance.read",
    "commerce.catalog.read",
    "workspace.preferences.read",
    "workspace.write",
    "proposals.read",
    "proposals.write",
    "proposals.share.create",
    "proposals.share.revoke",
    "pages.read",
    "commerce.files.read",
    "commerce.files.write",
    "commerce.files.delete",
    "orders.read",
    "website.connections.read",
  ] as const) {
    assert.equal(hasOrganizationCapability("member", capability), true, capability);
  }
});

test("admin compatibility preserves elevated management while reserving owner-only actions", () => {
  for (const capability of [
    "members.manage",
    "invitations.manage",
    "pages.manage",
    "pages.publish",
    "domains.manage",
    "orders.manage",
    "shop.manage",
    "website.connections.manage",
    "website.credentials.manage",
    "payments.connections.read",
  ] as const) {
    assert.equal(hasOrganizationCapability("admin", capability), true, capability);
  }
  for (const capability of [
    "members.grant_admin",
    "invitations.invite_admin",
    "shop.unpublish",
    "payments.activate",
    "payments.connections.manage",
    "network.links.manage",
    "network.grants.manage",
  ] as const) {
    assert.equal(hasOrganizationCapability("admin", capability), false, capability);
  }
});

test("unknown roles and capabilities fail closed", () => {
  assert.equal(isOrganizationRole("owner"), true);
  assert.equal(isOrganizationRole("superuser"), false);
  assert.equal(isOrganizationCapability("workspace.write"), true);
  assert.equal(isOrganizationCapability("workspace.admin"), false);
  assert.equal(hasOrganizationCapability("superuser", "workspace.read"), false);
  assert.equal(hasOrganizationCapability("member", "network.grants.manage"), false);
  assert.equal(hasOrganizationCapability("owner", "network.grants.manage"), false);
});

test("member management preserves owner and admin hierarchy constraints", () => {
  assert.equal(canManageOrganizationMember("owner", "member", "admin"), true);
  assert.equal(canManageOrganizationMember("owner", "admin", "member"), true);
  assert.equal(canManageOrganizationMember("owner", "owner", "member"), false);
  assert.equal(canManageOrganizationMember("admin", "member", "member"), true);
  assert.equal(canManageOrganizationMember("admin", "member", "admin"), false);
  assert.equal(canManageOrganizationMember("admin", "admin", "member"), false);
  assert.equal(canManageOrganizationMember("member", "member", "member"), false);
});

test("sensitive organization route families consume the centralized capability contract", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const commerceFiles = read("../src/routes/api/commerce.files.ts");
  const proposalShares = read("../src/routes/api/proposals.share.ts");
  const paymentConnections = read("../src/routes/api/customer-payment-connections.ts");
  const shop = read("../src/routes/api/storefront.shop.ts");
  const website = read("../src/routes/api/website.connect.ts");
  const domains = read("../src/lib/pages-domains.server.ts");

  assert.match(commerceFiles, /hasOrganizationCapability[\s\S]*commerce\.files\.read/);
  assert.match(commerceFiles, /commerce\.files\.write/);
  assert.match(commerceFiles, /commerce\.files\.delete/);
  assert.match(proposalShares, /proposals\.share\.create/);
  assert.match(proposalShares, /proposals\.share\.revoke/);
  assert.match(paymentConnections, /payments\.connections\.read/);
  assert.match(paymentConnections, /payments\.activate/);
  assert.match(paymentConnections, /payments\.connections\.manage/);
  assert.match(shop, /shop\.manage/);
  assert.match(shop, /shop\.unpublish/);
  assert.match(website, /website\.connections\.manage/);
  assert.match(domains, /domains\.manage/);
});

test("organization workspace reads and writes use the centralized compatibility capabilities", () => {
  const workspace = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  assert.ok(workspace.includes('hasOrganizationCapability(row.member_role, "workspace.read")'));
  assert.ok(workspace.includes('hasOrganizationCapability(organizationRole, "workspace.write")'));
  assert.equal(hasOrganizationCapability("member", "workspace.read"), true);
  assert.equal(hasOrganizationCapability("member", "workspace.write"), true);
  assert.equal(hasOrganizationCapability("unknown", "workspace.write"), false);
});

test("organization member, invitation, Pages and website credential routes use canonical capabilities", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const invitations = read("../src/routes/api/organizations.invitations.ts");
  const members = read("../src/routes/api/organizations.members.ts");
  const pages = read("../src/routes/api/pages.ts");
  const history = read("../src/routes/api/pages.history.ts");
  const publication = read("../src/routes/api/pages.publish.ts");
  const credentials = read("../src/routes/api/website.credentials.ts");
  const orders = read("../src/routes/api/storefront.orders.ts");

  assert.ok(invitations.includes('"invitations.manage"'));
  assert.ok(invitations.includes('"invitations.invite_admin"'));
  assert.ok(members.includes('"members.manage"'));
  assert.ok(members.includes('"members.grant_admin"'));
  assert.ok(pages.includes('"pages.manage"'));
  assert.ok(history.includes('"pages.manage"'));
  assert.ok(publication.includes('"pages.publish"'));
  assert.ok(credentials.includes('"website.credentials.manage"'));
  assert.ok(credentials.includes("INSERT INTO website_api_keys (id,organization_id,form_id,name,token_hash,token_prefix,token_last_four) SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)"));
  assert.ok(credentials.includes("AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)"));
  assert.ok(orders.includes('"orders.read"'));
  assert.ok(orders.includes('"orders.manage"'));
});


test("Store, Commerce files, payment settings and proposal links recheck current membership at write time", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const shop = read("../src/routes/api/storefront.shop.ts");
  const files = read("../src/routes/api/commerce.files.ts");
  const payments = read("../src/routes/api/customer-payment-connections.ts");
  const proposals = read("../src/routes/api/proposals.share.ts");

  assert.ok(shop.includes("UPDATE pages SET slug=") && shop.includes("AND role=?"));
  assert.ok(shop.includes("INSERT INTO pages") && shop.includes("m.role=?"));
  assert.ok(shop.includes("UPDATE page_routes SET is_published=1") && shop.includes("m.role=?"));
  assert.ok(shop.includes("DELETE FROM commerce_storefronts") && shop.includes("AND role=?"));
  assert.ok(files.includes("INSERT INTO commerce_product_files") && files.includes("AND role=?"));
  assert.ok(files.includes("DELETE FROM commerce_product_files") && files.includes("AND role=?"));
  assert.ok(payments.includes("UPDATE commerce_payment_connections SET status='active'") && payments.includes("AND role=?"));
  assert.ok(payments.includes("INSERT INTO commerce_payment_connections") && payments.includes("AND role=?"));
  assert.ok(payments.includes("DELETE FROM commerce_payment_connections") && payments.includes("AND role=?"));
  assert.ok(proposals.includes("INSERT INTO shared_proposals") && proposals.includes("AND role=?"));
  assert.ok(proposals.includes("UPDATE shared_proposals SET revoked_at") && proposals.includes("AND role=?"));
});


test("organization Guided Setup workspace assessment requires the canonical workspace.read capability", () => {
  const guided = readFileSync(new URL("../src/routes/api/guided-setup.ts", import.meta.url), "utf8");
  const getStart = guided.indexOf("GET: async");
  const capabilityCheck = guided.indexOf('hasOrganizationCapability(membership.role, "workspace.read")', getStart);
  const workspaceRead = guided.indexOf('SELECT data_json FROM organization_workspaces WHERE organization_id=?', getStart);
  assert.ok(getStart >= 0 && capabilityCheck > getStart && workspaceRead > capabilityCheck);
  assert.ok(guided.includes('SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?'));
});


test("organization read endpoints enforce their canonical domain capabilities", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const pages = read("../src/routes/api/pages.ts");
  const website = read("../src/routes/api/website.connect.ts");
  const shares = read("../src/routes/api/proposals.share.ts");
  assert.ok(pages.includes('hasOrganizationCapability(membership.role, "pages.read")'));
  assert.ok(website.includes('hasOrganizationCapability(role.role, "website.connections.read")'));
  assert.ok(shares.includes('hasOrganizationCapability(membership.role, "proposals.read")'));
  assert.ok(shares.includes("const { organizationId, membership } = access;"));
});


test("organization workspace GET applies the server-owned projection only to organization reads", () => {
  const workspace = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  assert.ok(workspace.includes('import { projectOrganizationWorkspace } from "@/lib/organization-workspace-projection"'));
  assert.ok(workspace.includes("projectOrganizationWorkspace("));
  assert.ok(workspace.includes('(capability) => hasOrganizationCapability(role, capability)'));
  assert.ok(workspace.includes('if (organizationId) {'));
  assert.ok(workspace.includes('code: projection.code'));
  assert.ok(workspace.includes('data = projection.data'));
});

test("current owner, admin and member compatibility grants include all first-slice read capabilities", () => {
  const readCapabilities = [
    "crm.read", "proposals.read", "delivery.read", "finance.read",
    "commerce.catalog.read", "workspace.preferences.read",
  ] as const;
  for (const role of ["owner", "admin", "member"] as const) {
    for (const capability of readCapabilities) {
      assert.equal(hasOrganizationCapability(role, capability), true, `${role}:${capability}`);
    }
  }
});


test("workspace mutation routes require read and write capabilities for every changed key", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const mutationHelper = read("../src/lib/organization-workspace-mutations.ts");
  const mutationRoute = read("../src/routes/api/workspace.mutations.ts");
  assert.ok(mutationHelper.includes("WORKSPACE_MUTATION_READ_CAPABILITIES"));
  assert.ok(mutationHelper.includes("resolveWorkspaceMutationReadCapabilities"));
  assert.ok(mutationRoute.includes("requiredReadCapabilities.every"));
  assert.ok(mutationRoute.includes('hasOrganizationCapability(membership.role, "workspace.read")'));
});

test("complete workspace restore requires every domain read capability", () => {
  const restore = readFileSync(new URL("../src/routes/api/workspace.restore.ts", import.meta.url), "utf8");
  assert.ok(restore.includes("hasFullOrganizationWorkspaceReadAccess(membership?.role)"));
  assert.equal(hasFullOrganizationWorkspaceReadAccess("owner"), true);
  assert.equal(hasFullOrganizationWorkspaceReadAccess("admin"), true);
  assert.equal(hasFullOrganizationWorkspaceReadAccess("member"), true);
  assert.equal(hasFullOrganizationWorkspaceReadAccess("unknown"), false);
});


test("organization Guided Setup counts only domains from the server-owned workspace projection", () => {
  const guided = readFileSync(new URL("../src/routes/api/guided-setup.ts", import.meta.url), "utf8");
  assert.ok(guided.includes("projectOrganizationWorkspace("));
  assert.ok(guided.includes("const visibleWorkspaceData = projection.data"));
  assert.ok(guided.includes("getAvailableWorkspaceSections("));
  assert.ok(guided.includes("availableSections: getAvailableWorkspaceSections("));
  assert.ok(guided.includes("hasFullOrganizationWorkspaceReadAccess(membership.role)"));
  assert.ok(guided.includes("Workspace financial records are invalid and could not be safely projected."));
  assert.equal(guided.includes("WORKSPACE_READ_DEPENDENCY"), false);
  for (const key of ["clients", "leads", "projects", "tasks", "savedProposals", "expenses", "digitalProducts", "timeEntries", "scopeChanges", "paymentRecords"]) {
    assert.ok(guided.includes(`recordCount(visibleWorkspaceData, "${key}")`), key);
  }
  assert.equal(guided.includes('recordCount(workspaceData, "clients")'), false);
});


test("organization workspace response describes completeness and the app refuses stale or partial recovery paths", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const workspace = read("../src/routes/api/workspace.ts");
  const app = read("../src/routes/app.lazy.tsx");
  assert.ok(workspace.includes("hasFullOrganizationWorkspaceReadAccess(viewerRole)"));
  assert.ok(workspace.includes("const readableCapabilities = ORGANIZATION_WORKSPACE_READ_CAPABILITIES.filter"));
  assert.ok(workspace.includes("const capabilities = [...new Set(ORGANIZATION_CAPABILITIES.filter"));
  assert.ok(workspace.includes("availableSections: getAvailableWorkspaceSections(capabilities, complete)"));
  assert.ok(workspace.includes('const accessRole = organizationId ? (typeof role === "string" ? role : "unknown") : "owner"'));
  assert.ok(workspace.includes("getAccess(accessRole)"));
  assert.ok(app.includes("validWorkspaceReadProjection(cloud.data)"));
  assert.ok(app.includes("clearWorkspaceView()"));
  assert.ok(app.includes("scope: workspaceAccessRef.current === true ? \"full-workspace\" : \"accessible-view\""));
  assert.ok(app.includes("parsed?.complete === false || parsed?.scope === \"accessible-view\""));
  assert.ok(app.includes("workspaceAccessRef.current !== true"));
});


test("organization workspace API exposes projection completeness for safe export and restore decisions", () => {
  const workspace = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  assert.ok(workspace.includes("hasFullOrganizationWorkspaceReadAccess(viewerRole)"));
  assert.ok(workspace.includes("const readableCapabilities = ORGANIZATION_WORKSPACE_READ_CAPABILITIES.filter"));
  assert.ok(workspace.includes("version: row.version ?? null, access"));
});

test("workspace UI clears stale organization data and distinguishes partial exports from complete backups", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(app.includes("function clearWorkspaceView()"));
  assert.ok(app.includes("clearWorkspaceView();"));
  assert.ok(app.includes("cached data is hidden"));
  assert.ok(app.includes("validWorkspaceReadProjection(cloud.data)"));
  assert.ok(app.includes('scope: workspaceAccessRef.current === true ? "full-workspace" : "accessible-view"'));
  assert.ok(app.includes("parsed?.complete === false || parsed?.scope === \"accessible-view\""));
  assert.ok(app.includes("A partial view cannot replace a full workspace."));
  assert.ok(app.includes("workspaceAccessRef.current !== true"));
});


test("workspace migration and autosave preserve normalized Finance records", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const restore = readFileSync(new URL("../src/routes/api/workspace.restore.ts", import.meta.url), "utf8");
  assert.ok(app.includes("...baseline,"));
  assert.ok(app.includes("await refreshWorkspaceBaseline()"));
  assert.ok(restore.includes("normalizeWorkspaceFinancials(rawData)"));
  assert.ok(restore.includes("validNormalizedWorkspaceFinancials(data)"));
  assert.ok(restore.includes("normalizeWorkspaceFinancials(parsed as Record<string, unknown>)"));
});


test("all direct organization workspace writers normalize legacy financial fields before persistence", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const commerce = read("../src/routes/api/storefront.orders.ts");
  const proposals = read("../src/routes/api/proposals.share.ts");
  const website = read("../src/routes/api/website.connect.ts");
  const personalWorkspace = read("../src/routes/api/workspace.ts");
  assert.ok(commerce.includes("normalizeWorkspaceFinancials(JSON.parse(workspace.data_json)"));
  assert.ok(commerce.includes("validWorkspaceData(data)"));
  assert.ok(commerce.includes("validNormalizedWorkspaceFinancials(data)"));
  assert.ok(commerce.includes('hasOrganizationCapability(membership.role, "crm.write")'));
  assert.ok(proposals.includes("normalizeWorkspaceFinancials(JSON.parse(latest.data_json)"));
  assert.ok(proposals.includes("validWorkspaceData(latestData)"));
  assert.ok(proposals.includes("validNormalizedWorkspaceFinancials(latestData)"));
  assert.ok(proposals.includes('hasOrganizationCapability(membership.role, "proposals.write")'));
  assert.ok(website.includes("normalizeWorkspaceFinancials(parsed as Record<string, unknown>)"));
  assert.ok(website.includes("validNormalizedWorkspaceFinancials(nextData)"));
  assert.ok(website.includes('hasOrganizationCapability(role.role, "crm.write")'));
  assert.ok(personalWorkspace.includes("normalizeWorkspaceFinancials(body.data as Record<string, unknown>)"));
});


test("organization read endpoints enforce capability checks before protected record queries", () => {
  const assertReadGateBeforeQuery = (path: string, capability: string, query: string) => {
    const code = readFileSync(new URL(path, import.meta.url), "utf8");
    const getStart = code.indexOf("GET: async");
    const capabilityCheck = code.indexOf('"' + capability + '"', getStart);
    const protectedQuery = code.indexOf(query, getStart);
    assert.ok(getStart >= 0, path + " has a GET handler");
    assert.ok(capabilityCheck > getStart, path + " checks " + capability);
    assert.ok(protectedQuery > capabilityCheck, path + " checks access before its protected query");
  };

  assertReadGateBeforeQuery("../src/routes/api/commerce.files.ts", "commerce.files.read", "SELECT id,object_key,file_name");
  assertReadGateBeforeQuery("../src/routes/api/proposals.share.ts", "proposals.read", "SELECT proposal_id,expires_at");
  assertReadGateBeforeQuery("../src/routes/api/storefront.orders.ts", "orders.read", "SELECT id,product_id");
  assertReadGateBeforeQuery("../src/routes/api/customer-payment-connections.ts", "payments.connections.read", "SELECT provider,environment,status");
  assertReadGateBeforeQuery("../src/routes/api/organizations.members.ts", "members.read", "SELECT m.user_id,u.email");
  assertReadGateBeforeQuery("../src/routes/api/organizations.invitations.ts", "invitations.manage", "SELECT id,email,role");
  assertReadGateBeforeQuery("../src/routes/api/pages.ts", "pages.read", "SELECT p.id,p.name");
  assertReadGateBeforeQuery("../src/routes/api/website.connect.ts", "website.connections.read", "SELECT id,public_id,organization_id");
  assertReadGateBeforeQuery("../src/routes/api/organization-map.ts", "organization.read", "SELECT id,name,organization_type");
  assertReadGateBeforeQuery("../src/routes/api/guided-setup.ts", "workspace.read", "SELECT data_json FROM organization_workspaces");
});


test("organization mutation handlers authorize the required capability before protected writes", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const handler = (code: string, method: string) => {
    const matches = [...code.matchAll(/(?:^|\n)\s*(GET|POST|PUT|PATCH|DELETE): async/g)];
    const index = matches.findIndex((match) => match[1] === method);
    assert.ok(index >= 0, method + " handler exists");
    const start = matches[index].index ?? 0;
    const next = matches[index + 1]?.index ?? code.length;
    return code.slice(start, next);
  };
  const assertGuardedWrite = (path: string, method: string, capability: string, statement: string) => {
    const block = handler(read(path), method);
    const gate = block.indexOf('"' + capability + '"');
    const write = block.indexOf(statement);
    assert.ok(gate >= 0, path + " " + method + " checks " + capability);
    assert.ok(write > gate, path + " " + method + " checks authorization before " + statement);
    assert.ok(
      block.slice(write).includes("EXISTS (SELECT 1 FROM organization_memberships"),
      path + " " + method + " rechecks current membership in the write statement",
    );
  };

  assertGuardedWrite("../src/routes/api/pages.ts", "POST", "pages.manage", "INSERT INTO pages");
  assertGuardedWrite("../src/routes/api/pages.ts", "PATCH", "pages.manage", "UPDATE pages SET");
  assertGuardedWrite("../src/routes/api/pages.history.ts", "POST", "pages.manage", "UPDATE pages SET");
  assertGuardedWrite("../src/routes/api/pages.publish.ts", "POST", "pages.publish", "INSERT INTO page_publications");
  assertGuardedWrite("../src/routes/api/pages.publish.ts", "DELETE", "pages.publish", "UPDATE pages SET");
  assertGuardedWrite("../src/routes/api/storefront.shop.ts", "PUT", "shop.manage", "UPDATE pages SET");
  assertGuardedWrite("../src/routes/api/storefront.shop.ts", "DELETE", "shop.unpublish", "UPDATE pages SET");
  assertGuardedWrite("../src/routes/api/organizations.members.ts", "PATCH", "members.manage", "UPDATE organization_memberships SET");
  assertGuardedWrite("../src/routes/api/organizations.invitations.ts", "POST", "invitations.manage", "INSERT INTO organization_invitations");
  assertGuardedWrite("../src/routes/api/organizations.invitations.ts", "DELETE", "invitations.manage", "UPDATE organization_invitations SET");
  assertGuardedWrite("../src/routes/api/website.connect.ts", "POST", "website.connections.manage", "INSERT INTO website_forms");
  assertGuardedWrite("../src/routes/api/website.connect.ts", "PATCH", "website.connections.manage", "UPDATE website_forms SET");
  assertGuardedWrite("../src/routes/api/website.connect.ts", "DELETE", "website.connections.manage", "DELETE FROM website_forms");
});

test("public storefront order creation remains separate from staff organization capabilities", () => {
  const orders = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");
  const starts = [...orders.matchAll(/(?:^|\n)\s*(GET|POST|PATCH): async/g)];
  const postIndex = starts.findIndex((match) => match[1] === "POST");
  assert.ok(postIndex >= 0, "public order creation handler exists");
  const postStart = starts[postIndex].index ?? 0;
  const postEnd = starts[postIndex + 1]?.index ?? orders.length;
  const publicCreate = orders.slice(postStart, postEnd);
  assert.ok(publicCreate.includes("sameOrigin(request)"));
  assert.ok(publicCreate.includes("commerce-order-create"));
  assert.equal(publicCreate.includes("getOrganizationMembership("), false);
  assert.equal(publicCreate.includes('"orders.manage"'), false);
});


test("Website enquiry-to-CRM actions require CRM read and write capabilities", () => {
  const website = readFileSync(new URL("../src/routes/api/website.connect.ts", import.meta.url), "utf8");
  const createLead = website.indexOf('if (action === "createLead")');
  const linkClient = website.indexOf('if (action === "linkClient")');
  assert.ok(createLead >= 0 && linkClient > createLead);
  for (const [action, start] of [["createLead", createLead], ["linkClient", linkClient]] as const) {
    const nextAction = action === "createLead" ? linkClient : website.indexOf('if (action === "toggle")', linkClient);
    const block = website.slice(start, nextAction > start ? nextAction : website.length);
    assert.ok(block.includes('hasOrganizationCapability(role.role, "crm.read")'), action + " requires CRM read");
    assert.ok(block.includes('hasOrganizationCapability(role.role, "crm.write")'), action + " requires CRM write");
  }
});

test("Commerce order-to-client linking requires CRM read as well as CRM write", () => {
  const orders = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");
  const linkCustomer = orders.indexOf("if (linkCustomer)");
  const customerQuery = orders.indexOf("SELECT customer_name,customer_email,client_id", linkCustomer);
  assert.ok(linkCustomer >= 0 && customerQuery > linkCustomer);
  const guard = orders.slice(linkCustomer, customerQuery);
  assert.ok(guard.includes('hasOrganizationCapability(membership.role, "orders.manage")'));
  assert.ok(guard.includes('hasOrganizationCapability(membership.role, "crm.read")'));
  assert.ok(guard.includes('hasOrganizationCapability(membership.role, "crm.write")'));
});


test("Website Connect and Commerce redact CRM links without crm.read", () => {
  const website = readFileSync(new URL("../src/routes/api/website.connect.ts", import.meta.url), "utf8");
  const orders = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(website.includes('const canReadCrm = hasOrganizationCapability(role.role, "crm.read")'));
  assert.ok(website.includes("CASE WHEN ?=1 THEN s.client_id ELSE NULL END AS client_id"));
  assert.ok(website.includes(".bind(canReadCrm ? 1 : 0, organizationId)"));
  assert.ok(orders.includes('const canReadCrm = hasOrganizationCapability(membership.role, "crm.read")'));
  assert.ok(orders.includes("client_id: null"));
  assert.ok(app.includes("canManageOrders && canReadCrm && canWriteCrm"));
  assert.ok(app.includes("canReadCrm && canWriteCrm && !leads.some"));
  assert.ok(app.includes("item.email && !item.client_id && canReadCrm && canWriteCrm"));
  assert.ok(app.includes("if (update.linkCustomer && (!canManageOrders || !canReadCrm || !canWriteCrm))"));
});


test("remaining organization read endpoints enforce the intended staff capability or owner-scoped boundary", () => {
  const domainHelper = readFileSync(new URL("../src/lib/pages-domains.server.ts", import.meta.url), "utf8");
  const domainRoute = readFileSync(new URL("../src/routes/api/pages.domains.ts", import.meta.url), "utf8");
  const shop = readFileSync(new URL("../src/routes/api/storefront.shop.ts", import.meta.url), "utf8");
  const credentials = readFileSync(new URL("../src/routes/api/website.credentials.ts", import.meta.url), "utf8");
  const organizations = readFileSync(new URL("../src/routes/api/organizations.ts", import.meta.url), "utf8");
  const exportRoute = readFileSync(new URL("../src/routes/api/workspace.export.ts", import.meta.url), "utf8");

  const domainGet = domainRoute.slice(domainRoute.indexOf("GET: async"), domainRoute.indexOf("POST: async"));
  assert.ok(domainGet.includes("authorizePageDomainRequest("));
  assert.ok(domainHelper.includes('"domains.manage"'));
  assert.ok(domainGet.indexOf("authorizePageDomainRequest(") < domainGet.indexOf('"SELECT id FROM pages'));

  const shopGet = shop.slice(shop.indexOf("GET: async"), shop.indexOf("PUT: async"));
  assert.ok(shopGet.includes('hasOrganizationCapability(membership?.role, "shop.manage")'));
  assert.ok(shopGet.indexOf('"shop.manage"') < shopGet.indexOf('"SELECT slug,updated_at,status,is_discoverable FROM pages'));

  const credentialsGet = credentials.slice(credentials.indexOf("GET: async"), credentials.indexOf("POST: async"));
  assert.ok(credentialsGet.includes('hasOrganizationCapability(role.role, "website.credentials.manage")'));
  assert.ok(credentialsGet.indexOf('"website.credentials.manage"') < credentialsGet.indexOf('"SELECT id,name,token_prefix'));

  const organizationsGet = organizations.slice(organizations.indexOf("GET: async"), organizations.indexOf("POST: async"));
  assert.ok(organizationsGet.includes("WHERE m.user_id=?"));
  assert.ok(organizationsGet.includes(".bind(user.id)"));
  assert.equal(organizationsGet.includes("SELECT data_json FROM organization_workspaces"), false);

  assert.ok(exportRoute.includes("SELECT data_json, updated_at FROM workspaces WHERE user_id=?"));
  assert.equal(exportRoute.includes("organization_workspaces"), false);
});

test("public and integration read/write principals do not inherit employee organization grants", () => {
  const storefront = readFileSync(new URL("../src/routes/api/storefront.ts", import.meta.url), "utf8");
  const publicProposals = readFileSync(new URL("../src/routes/api/proposals.public.ts", import.meta.url), "utf8");
  const apiSubmissions = readFileSync(new URL("../src/routes/api/website.v1.submissions.ts", import.meta.url), "utf8");

  assert.ok(storefront.includes("page_type='store' AND p.status='published'"));
  assert.ok(storefront.includes("p.status='published'"));
  assert.ok(storefront.includes("item.status === \"Published\""));
  assert.equal(storefront.includes("getOrganizationMembership("), false);

  assert.ok(publicProposals.includes("lookupPublicProposal(token)"));
  assert.ok(publicProposals.includes("revoked_at"));
  assert.equal(publicProposals.includes("getOrganizationMembership("), false);

  assert.ok(apiSubmissions.includes("authorization.match(/^Bearer (core_live_"));
  assert.ok(apiSubmissions.includes("k.revoked_at IS NULL"));
  assert.equal(apiSubmissions.includes("getOrganizationMembership("), false);
});
