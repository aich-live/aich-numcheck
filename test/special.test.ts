// Exercise signed zeros, domain errors and extreme binary64 values.
// Huge angles follow the seed's finite-precision reduction.
import { expect, test } from "vitest";
import libm, * as named from "../src/index.js";

test("both entry points expose the same functions", () => {
  for (const name of Object.keys(libm) as (keyof typeof libm)[]) expect(named[name]).toBe(libm[name]);
});

const edges = [NaN, -Infinity, Infinity, -0, 0, Number.MIN_VALUE, -Number.MIN_VALUE];

test.each(["sin", "cos", "tan", "asin", "acos", "atan", "exp", "log"] as const)(
  "%s handles special values",
  name => {
    for (const x of edges) expect(libm[name](x)).toBe(Math[name](x));
  },
);

test("atan2 preserves quadrant signs", () => {
  for (const y of edges) {
    for (const x of edges) expect(libm.atan2(y, x)).toBe(Math.atan2(y, x));
  }
});

test("pow handles signed bases and nonfinite exponents", () => {
  for (const x of edges) {
    for (const y of [0, 2, 3, -3, NaN, Infinity, -Infinity]) {
      expect(libm.pow(x, y)).toBe(Math.pow(x, y));
    }
  }
});

test("subnormal outputs and domain boundaries", () => {
  expect(libm.exp(-745)).toBe(Number.MIN_VALUE);
  expect(libm.exp(-746)).toBe(0);
  expect(libm.exp(710)).toBe(Infinity);
  expect(libm.asin(1)).toBe(Math.PI / 2);
  expect(libm.acos(-1)).toBe(Math.PI);
  expect(libm.asin(1.01)).toBeNaN();
  expect(libm.acos(-1.01)).toBeNaN();
});

test.each(["sin", "cos", "tan"] as const)("%s reduces huge angles", name => {
  for (const x of [1e7, -1e20, 1e100, Number.MAX_VALUE, -Number.MAX_VALUE]) {
    const result = libm[name](x);
    expect(Number.isFinite(result)).toBe(true);
    expect(result).toBe(libm[name](x % (2 * Math.PI)));
  }
});
