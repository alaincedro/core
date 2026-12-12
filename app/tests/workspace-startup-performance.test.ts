import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
const workspaceRoute = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
const accessStart = workspace.indexOf("async function checkAccess()");
const accessCheck = workspace.slice(accessStart, workspace.indexOf("useEffect", accessStart));
const cloudStart = workspace.indexOf("async function connectCloud()");
const cloudConnection = workspace.slice(cloudStart, workspace.indexOf("\n  }, [ready, accessChecked", cloudStart));

test("workspace cloud startup reuses the already verified session", () => {
  assert.match(accessCheck, /fetch\("\/api\/auth\/me"/);
  assert.doesNotMatch(cloudConnection, /fetch\("\/api\/auth\/me"/);
});

test("workspace status and authorized cloud data load concurrently", () => {
  assert.match(cloudConnection, /Promise\.all\(\[/);
  assert.match(cloudConnection, /fetch\("\/api\/system\/status"/);
  assert.match(cloudConnection, /fetch\(.*api\/workspace\?organizationId=/);
});


test("team workspace GET resolves membership and workspace in one query", () => {
  const getHandler = workspaceRoute.slice(
    workspaceRoute.indexOf("GET: async"),
    workspaceRoute.indexOf("PUT: async"),
  );
  assert.match(getHandler, /LEFT JOIN organization_workspaces/);
  assert.match(getHandler, /m\.organization_id=\? AND m\.user_id=u\.id/);
  assert.doesNotMatch(getHandler, /SELECT role FROM organization_memberships/);
});
