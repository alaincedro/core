import { AsyncLocalStorage } from "node:async_hooks";

type WorkerContext = {
  waitUntil: (promise: Promise<unknown>) => void;
};

const workerContext = new AsyncLocalStorage<WorkerContext>();

export function runWithWorkerContext<T>(
  waitUntil: WorkerContext["waitUntil"] | undefined,
  work: () => T,
) {
  return waitUntil ? workerContext.run({ waitUntil }, work) : work();
}

export function scheduleBackgroundWork(promise: Promise<unknown>) {
  const context = workerContext.getStore();
  if (!context) return false;
  context.waitUntil(
    promise.catch((error) => {
      console.error("Background task failed:", error);
    }),
  );
  return true;
}
