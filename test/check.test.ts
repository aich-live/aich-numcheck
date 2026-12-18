// Run the installed command's entry point against temporary source trees.
// Check diagnostics, exclusions and exit status together.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

function check(...args: string[]) {
  return spawnSync(process.execPath, ["bin/numcheck.mjs", "lint", ...args], { encoding: "utf8" });
}

test("the tools avoid native calls and general exponentiation", () => {
  expect(check("src").status).toBe(0);
});

test("missing directories and missing arguments fail", () => {
  expect(check().status).toBe(2);
  expect(check("missing-directory").status).toBe(2);
});

test("reports offending source lines across directories", () => {
  const root = mkdtempSync(join(tmpdir(), "numcheck-"));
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
    const diagnostics = result.stdout.trim().split("\n");
    expect(diagnostics.map(line => line.slice(root.length + 1).split(" → ")[0])).toEqual([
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

test("file paths, comment reasons and config allow lists", () => {
  const root = mkdtempSync(join(tmpdir(), "numcheck-"));
  try {
    const config = join(root, "config.json");
    const path = join(root, "source.ts");
    writeFileSync(config, '{"allow":["exp"]}');
    writeFileSync(path, [
      "Math.sin(x) // numcheck-allow: rendering",
      "// numcheck-allow: rendering",
      "Math.cos(x)",
      "Math.exp(x)",
      "Math.log(x) // numcheck-allow:",
    ].join("\n"));
    const result = check(path, "--config", config);
    expect(result.status).toBe(1);
    expect(result.stdout.trim().split("\n")).toHaveLength(1);
    expect(result.stdout).toContain("@stdlib/math-base-special-ln");
  } finally {
    rmSync(root, { recursive: true });
  }
});
