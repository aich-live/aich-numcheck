// The model computes platform-dependent Math functions only through libm, the ports stay within their error
// bound of the native results, and their bits are pinned: the same digest on arm64 and x86_64.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { libm } from "./index.js";

const packageRoot = new URL("../../../", import.meta.url).pathname;
const native = /\bMath\.(a?sinh?|a?cosh?|a?tanh?|atan2|exp|expm1|log(1p|2|10)?|pow|cbrt)\b/;
// An exponent other than 2 or 0.5 goes through the platform's pow; BigInt powers are exact.
const exponent = /(?<!\d+n\s*)(?<![/*])\*\*(?![/*])\s*(?![\s/*]|(2|0\.5)(?![\w.]))/;

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap(name => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "libm" || name === "node_modules" ? [] : sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

test("model code calls no platform-dependent Math function", () => {
  const found = ["src", "test"].flatMap(folder => sources(join(packageRoot, folder))).flatMap(path =>
    readFileSync(path, "utf8").split("\n").flatMap((line, index) => {
      const code = line.replace(/\/\/.*$/, "");
      if (/^\s*(\*|\/\*)/.test(code)) return [];
      const place = `${path.slice(packageRoot.length)}:${index + 1}`;
      return native.test(code) || exponent.test(code) ? [place] : [];
    }));
  expect(found).toEqual([]);
});

const view = new DataView(new ArrayBuffer(8));
function ordered(value: number): bigint {
  view.setFloat64(0, value);
  const bits = view.getBigInt64(0);
  return bits < 0n ? -(bits & 0x7fffffffffffffffn) : bits;
}
const ulps = (a: number, b: number): number =>
  Object.is(a, b) ? 0 : Math.abs(Number(ordered(a) - ordered(b)));

let state = 2026;
const random = (): number => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const sample = (make: () => number): number[] => Array.from({ length: 20000 }, make);
// Inputs use the ports too: a native power would give each machine different inputs.
const angles = sample(() => (random() - 0.5) * 2 * libm.pow(10, random() * 7 - 3));
const unit = sample(() => random() * 2 - 1);
const positive = sample(() => libm.pow(10, random() * 20 - 10));

test.each([
  ["sin", 1, angles], ["cos", 1, angles], ["tan", 2, angles], ["atan", 1, angles], ["asin", 2, unit],
  ["acos", 2, unit], ["exp", 1, angles.map(value => value % 700)], ["log", 1, positive],
] as const)("%s stays within %i ulp of the native result", (name, bound, inputs) => {
  const port = libm[name] as (value: number) => number;
  const reference = Math[name] as (value: number) => number;
  expect(Math.max(...inputs.map(value => ulps(port(value), reference(value))))).toBeLessThanOrEqual(bound);
});

test("atan2 and pow stay close to the native results", () => {
  const errors = angles.map((y, i) => ulps(libm.atan2(y, unit[i]!), Math.atan2(y, unit[i]!)));
  expect(Math.max(...errors)).toBeLessThanOrEqual(1);
  const relative = positive.map((x, i) =>
    Math.abs(libm.pow(x % 50, unit[i]! * 3) / Math.pow(x % 50, unit[i]! * 3) - 1));
  expect(Math.max(...relative)).toBeLessThan(1e-13);
  expect([libm.pow(-2, 3), libm.pow(0, -1), libm.pow(-2, 0.5), libm.pow(5, 0)])
    .toEqual([-8, Infinity, NaN, 1]);
  const specials = [[1, Infinity], [-3, Infinity], [0.5, -Infinity], [-Infinity, 0.5], [-0, 0.5], [2, 10]];
  for (const [x, y] of specials) expect(libm.pow(x!, y!)).toBe(Math.pow(x!, y!));
});

test("the results are the same bits on every machine", () => {
  const digest = createHash("sha256");
  const add = (value: number): void => {
    view.setFloat64(0, value);
    digest.update(new Uint8Array(view.buffer));
  };
  for (const [i, value] of angles.entries()) {
    for (const name of ["sin", "cos", "tan", "atan", "exp"] as const) add(libm[name](value % 700));
    add(libm.atan2(value, unit[i]!));
    add(libm.asin(unit[i]!));
    add(libm.acos(unit[i]!));
    add(libm.log(positive[i]!));
    add(libm.pow(positive[i]!, unit[i]! * 3));
  }
  expect(digest.digest("hex")).toBe("13105ecc6f7f57dcfa9d21a614c0973f0bd01893cd8e2c4c3a32a4c7e533611e");
});
