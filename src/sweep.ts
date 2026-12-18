// Build binary64 inputs from exact dyadic grids.
// Encode output words in network order regardless of native byte order.
import { createHash } from "node:crypto";

export function word(x: number): Buffer {
  const bytes = Buffer.allocUnsafe(8);
  bytes.writeDoubleBE(x);
  return bytes;
}

export const bits = (x: number) => word(x).toString("hex");
export const hash = (words: string[]) =>
  createHash("sha256").update(Buffer.from(words.join(""), "hex")).digest("hex");

const special = [0, -0, Number.MIN_VALUE, -Number.MIN_VALUE, Infinity, -Infinity, NaN,
  1e100, -1e100, Number.MAX_VALUE, -Number.MAX_VALUE];

interface Range {
  start: number;
  step: number;
  count: number;
  divisor?: number;
}

function grid({ start, step, count, divisor = 1 }: Range): number[] {
  if (![start, step, count, divisor].every(Number.isSafeInteger) || count < 1 || divisor < 1 ||
      (BigInt(divisor) & BigInt(divisor) - 1n) !== 0n ||
      !Number.isSafeInteger(step * (count - 1)) || !Number.isSafeInteger(start + step * (count - 1))) {
    throw new Error("Expected safe integer grid and power-of-two divisor");
  }
  return Array.from({ length: count }, (_, i) => (start + step * i) / divisor);
}

export function inputs(spec: { ranges?: Range[], values?: number[] }): number[] {
  if (!spec || typeof spec !== "object" || Object.keys(spec).some(k => !["ranges", "values"].includes(k))) {
    throw new Error("Expected ranges or values");
  }
  const { ranges = [], values = [] } = spec;
  if (!Array.isArray(values) || !values.every(Number.isFinite) || !Array.isArray(ranges)) {
    throw new Error("Expected numeric values and an array of ranges");
  }
  return [...ranges.flatMap(grid), ...values, ...special];
}

export function randomUnit() {
  let state = 2026;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
