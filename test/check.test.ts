// Run the installed command's entry point against temporary source trees.
// Check diagnostics, exclusions and exit status together.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

function check(...args: string[]) {
  return spawnSync(process.execPath, ["bin/libm.mjs", "check", ...args], { encoding: "utf8" });
}

test("the ports avoid native calls and general exponentiation", () => {
  expect(check("src").status).toBe(0);
});

test("missing directories and missing arguments fail", () => {
  expect(check().status).toBe(2);
  expect(check("missing-directory").status).toBe(2);
});

test("reports offending source lines across directories", () => {
  const root = mkdtempSync(join(tmpdir(), "libm-"));
  try {
    const nested = join(root, "a", "nested");
    const other = join(root, "b");
    const deps = join(other, "node_modules");
    mkdirSync(nested, { recursive: true });
    mkdirSync(deps, { recursive: true });
    writeFileSync(join(deps, "skip.js"), "Math.cos(x)");
    writeFileSync(join(other, "skip.md"), "Math.cos(x)");
    writeFileSync(join(nested, "a.tsx"), [
      "// Math.sin(x)",
      "/* Math.log(x)",
      "x ** 3 */ Math . atan2(y, x)",
      "Math.sqrt(x) + x ** 2 + x ** 0.5",
      "2n ** 4n",
      "x ** 20",
      "x ** 0.51",
      "x ** y",
      "'Math.exp(x)'",
    ].join("\n"));
    writeFileSync(join(other, "b.mjs"), "Math.log1p(x)\nx ** -2");
    const result = check(join(root, "a"), other);
    expect(result.status).toBe(1);
    expect(result.stdout.trim().split("\n").map(line => line.slice(root.length + 1))).toEqual([
      join("a", "nested", "a.tsx:3: x ** 3 */ Math . atan2(y, x)"),
      join("a", "nested", "a.tsx:6: x ** 20"),
      join("a", "nested", "a.tsx:7: x ** 0.51"),
      join("a", "nested", "a.tsx:8: x ** y"),
      join("b", "b.mjs:1: Math.log1p(x)"),
      join("b", "b.mjs:2: x ** -2"),
    ]);
  } finally {
    rmSync(root, { recursive: true });
  }
});
