// Compare the ported routines with native results on deterministic samples.
// Pin the complete output stream independently of the native implementation.
import { expect, test } from "vitest";
import libm from "../src/index.js";
import { digest, inputs } from "../scripts/sweep.mjs";

const { angles, unit, positive } = inputs(libm);

const view = new DataView(new ArrayBuffer(8));
function ordered(value: number): bigint {
  view.setFloat64(0, value);
  const bits = view.getBigInt64(0);
  return bits < 0n ? -(bits & 0x7fffffffffffffffn) : bits;
}
const ulps = (a: number, b: number): number =>
  Object.is(a, b) ? 0 : Math.abs(Number(ordered(a) - ordered(b)));

test.each([
  ["sin", 1, angles], ["cos", 1, angles], ["tan", 2, angles], ["atan", 1, angles], ["asin", 2, unit],
  ["acos", 2, unit], ["exp", 1, angles.map(value => value % 700)], ["log", 1, positive],
] as const)("%s stays within %i ulp of the native result", (name, bound, inputs) => {
  const port = libm[name] as (value: number) => number;
  const reference = Math[name] as (value: number) => number;
  const maximum = Math.max(...inputs.map(value => ulps(port(value), reference(value))));
  console.log(name, maximum);
  expect(maximum).toBeLessThanOrEqual(bound);
});

test("atan2 and pow stay close to the native results", () => {
  const errors = angles.map((y, i) => ulps(libm.atan2(y, unit[i]!), Math.atan2(y, unit[i]!)));
  expect(Math.max(...errors)).toBeLessThanOrEqual(1);
  const powers = positive.map((x, i) =>
    ulps(libm.pow(x % 50, unit[i]! * 3), Math.pow(x % 50, unit[i]! * 3)));
  console.log("atan2", Math.max(...errors), "pow", Math.max(...powers));
  expect(Math.max(...powers)).toBeLessThanOrEqual(64);
  const relative = positive.map((x, i) =>
    Math.abs(libm.pow(x % 50, unit[i]! * 3) / Math.pow(x % 50, unit[i]! * 3) - 1));
  expect(Math.max(...relative)).toBeLessThan(1e-13);
  expect([libm.pow(-2, 3), libm.pow(0, -1), libm.pow(-2, 0.5), libm.pow(5, 0)])
    .toEqual([-8, Infinity, NaN, 1]);
  const specials = [[1, Infinity], [-3, Infinity], [0.5, -Infinity], [-Infinity, 0.5], [-0, 0.5], [2, 10]];
  for (const [x, y] of specials) expect(libm.pow(x!, y!)).toBe(Math.pow(x!, y!));
});

test("the seed sweep matches the pinned binary64 digest", () => {
  expect(digest(libm, { angles, unit, positive })).toBe(
    "13105ecc6f7f57dcfa9d21a614c0973f0bd01893cd8e2c4c3a32a4c7e533611e",
  );
});
