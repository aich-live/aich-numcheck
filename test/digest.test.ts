// Exercise baseline files through the executable and check raw word ordering.
// Cover exact sampling constraints and signed adjacent values.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "vitest";
import { bits, inputs } from "../src/sweep.ts";
import { distance } from "../src/survey.ts";

test("dyadic grids and special words", () => {
  const range = { start: -1, step: 1, count: 3, divisor: 4 };
  const values = inputs({ ranges: [range] });
  expect(values.slice(0, 3)).toEqual([-0.25, 0, 0.25]);
  expect(values.slice(3, 6).map(bits)).toEqual(["0000000000000000", "8000000000000000", "0000000000000001"]);
  expect(() => inputs({ ranges: [{ ...range, divisor: 3 }] })).toThrow();
  expect(distance(-Number.MIN_VALUE, Number.MIN_VALUE)).toBe(2n);
  expect(distance(-1, -1 - Number.EPSILON)).toBe(1n);
});

test("record, verify and locate a changed function", () => {
  const dir = mkdtempSync(join(tmpdir(), "numcheck-"));
  const file = join(dir, "baseline.json");
  const run = (flag: string, name = "square") => spawnSync(process.execPath, [
    "bin/numcheck.mjs", "digest", "examples/square.mjs", "--inputs", "examples/inputs.json",
    "--export", name, flag, file,
  ], { encoding: "utf8" });
  try {
    const recorded = run("--record");
    expect(recorded.status).toBe(0);
    expect(JSON.parse(readFileSync(file, "utf8")).sha256).toEqual(recorded.stdout.trim());
    expect(run("--verify").status).toBe(0);
    const changed = run("--verify", "identity");
    expect(changed.status).toBe(1);
    expect(changed.stderr).toContain("input -16 c030000000000000");
    expect(run("--verify", "missing").status).toBe(2);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("survey reports every reference in both formats", () => {
  const result = spawnSync(process.execPath, ["bin/numcheck.mjs", "survey"], { encoding: "utf8" });
  expect(result.status).toBe(0);
  const [json, row] = result.stdout.trim().split("\n");
  const { count, results } = JSON.parse(json);
  expect(count).toBe(200000);
  expect(results).toHaveLength(22);
  for (const { name, digest, maxUlp } of results) {
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(maxUlp).toMatch(/^\d+$/);
    expect(row).toContain(name + " " + digest.slice(0, 12) + "/" + maxUlp);
  }
});

test.each(["--json", "--markdown"])("survey selects %s", flag => {
  const args = ["bin/numcheck.mjs", "survey", flag];
  const result = spawnSync(process.execPath, args, { encoding: "utf8" });
  expect(result.status).toBe(0);
  const output = result.stdout.trim();
  expect(output.split("\n")).toHaveLength(1);
  if (flag === "--json") expect(JSON.parse(output).results).toHaveLength(22);
  else expect(output).toMatch(/^\| .* \| sin [a-f0-9]{12}\/\d+, .* \|$/);
}, 30000);
