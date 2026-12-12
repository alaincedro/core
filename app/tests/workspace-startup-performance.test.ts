import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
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
