import assert from "node:assert/strict";
import { test } from "node:test";
import { runWithWorkerContext, scheduleBackgroundWork } from "../src/lib/worker-context.server.ts";

test("background work is attached to the active Worker execution context", async () => {
  let scheduled: Promise<unknown> | null = null;
  const result = await runWithWorkerContext(
    (promise) => {
      scheduled = promise;
    },
    async () => scheduleBackgroundWork(Promise.resolve("queued")),
  );
  assert.equal(result, true);
  assert.ok(scheduled);
  await scheduled;
});

test("background work falls back to synchronous processing outside a Worker context", () => {
  assert.equal(scheduleBackgroundWork(Promise.resolve()), false);
});
