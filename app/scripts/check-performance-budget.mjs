import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const assetsDir = fileURLToPath(new URL("../dist/client/assets/", import.meta.url));
const files = await readdir(assetsDir);
const cssFiles = files.filter((file) => file.endsWith(".css"));
const workspaceChunks = files.filter((file) => /^app\.lazy-.+\.js$/.test(file));

if (cssFiles.length === 0) throw new Error("No production CSS assets found. Run the production build first.");
if (workspaceChunks.length !== 1) throw new Error(`Expected one lazy workspace chunk, found ${workspaceChunks.length}.`);

async function measure(file) {
  const bytes = await readFile(join(assetsDir, file));
  return { file, raw: bytes.byteLength, gzip: gzipSync(bytes, { level: 9 }).byteLength };
}

const css = await Promise.all(cssFiles.map(measure));
const workspace = await Promise.all(workspaceChunks.map(measure));
const cssGzip = css.reduce((sum, item) => sum + item.gzip, 0);
const workspaceGzip = workspace.reduce((sum, item) => sum + item.gzip, 0);
const budgets = [
  { name: "Global CSS (gzip)", actual: cssGzip, limit: 72 * 1024 },
  // Q-016 access-aware controls and derived Finance views add a small amount of guard logic; the ledger itself remains a separate lazy chunk.
  { name: "Lazy workspace route (gzip)", actual: workspaceGzip, limit: 85.5 * 1024 },
];

for (const item of [...css, ...workspace]) {
  console.log(`${item.file}: ${(item.raw / 1024).toFixed(1)} KiB raw, ${(item.gzip / 1024).toFixed(1)} KiB gzip`);
}
let failed = false;
for (const budget of budgets) {
  const pass = budget.actual <= budget.limit;
  console.log(`${pass ? "PASS" : "FAIL"} ${budget.name}: ${(budget.actual / 1024).toFixed(1)} / ${(budget.limit / 1024).toFixed(1)} KiB`);
  failed ||= !pass;
}
if (failed) process.exit(1);
