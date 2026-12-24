import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { EFFECTIVE_PLAN_SQL } from "../src/lib/plan-entitlements.ts";

const root = new URL("../", import.meta.url);

function migratedDatabase() {
  const database = new DatabaseSync(":memory:");
  const folder = new URL("migrations/", root);
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".sql")).sort()) {
    database.exec(readFileSync(new URL(file, folder), "utf8"));
  }
  return database;
}

function sourceFiles(folder: string): string[] {
  return readdirSync(new URL(folder, root), { withFileTypes: true }).flatMap((entry) => {
    const path = folder + entry.name;
    if (entry.isDirectory()) return sourceFiles(path + "/");
    return path.endsWith(".ts") || path.endsWith(".tsx") ? [path] : [];
  });
}

/** Complete SQL literals only: fragments joined at runtime are skipped. */
function statements(source: string) {
  const literal = /(["'`])((?:SELECT|INSERT|UPDATE|DELETE|WITH)\s(?:(?!\1)[^\\]|\\.)*)\1(\s*\+)?/g;
  return [...source.matchAll(literal)]
    .filter((match) => !match[3])
    .map((match) => match[2].replaceAll("${EFFECTIVE_PLAN_SQL}", EFFECTIVE_PLAN_SQL))
    .filter((sql) => !sql.includes("${") && /\b(FROM|INTO|SET)\b/.test(sql));
}

test("every SQL statement in the application compiles against the migrated schema", () => {
  const database = migratedDatabase();
  const failures: string[] = [];
  let checked = 0;
  for (const file of sourceFiles("src/")) {
    for (const sql of statements(readFileSync(new URL(file, root), "utf8"))) {
      checked += 1;
      try {
        database.prepare(sql);
      } catch (error) {
        failures.push(`${file}: ${(error as Error).message}\n    ${sql.slice(0, 160)}`);
      }
    }
  }
  assert.ok(checked > 100, `Expected to find the application's SQL, found only ${checked} statements`);
  assert.deepEqual(failures, []);
});
