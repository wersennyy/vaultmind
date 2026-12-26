import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Enumerate files ourselves: shell wildcard expansion differs on Windows.
const root = fileURLToPath(new URL("../", import.meta.url));
const files = readdirSync(new URL("../test/", import.meta.url))
  .filter((name) => name.endsWith(".test.ts"))
  .sort()
  .map((name) => `test/${name}`);
if (!files.length) throw new Error("No test files found.");
const result = spawnSync(process.execPath, ["--experimental-strip-types", "--test", ...files], {
  cwd: root, stdio: "inherit",
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
