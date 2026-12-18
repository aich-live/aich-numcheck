// Recreate the seed inputs once with the ported power function.
// Hash results in iteration order as big-endian binary64 words.
import { createHash } from "node:crypto";

export function inputs(libm) {
  let state = 2026;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const sample = make => Array.from({ length: 20000 }, make);
  const angles = sample(() => (random() - 0.5) * 2 * libm.pow(10, random() * 7 - 3));
  const unit = sample(() => random() * 2 - 1);
  const positive = sample(() => libm.pow(10, random() * 20 - 10));
  return { angles, unit, positive };
}

export function digest(math, { angles, unit, positive }) {
  const hash = createHash("sha256");
  const bytes = Buffer.alloc(8);
  const add = value => {
    bytes.writeDoubleBE(value);
    hash.update(bytes);
  };
  for (const [i, value] of angles.entries()) {
    for (const name of ["sin", "cos", "tan", "atan", "exp"]) add(math[name](value % 700));
    add(math.atan2(value, unit[i]));
    add(math.asin(unit[i]));
    add(math.acos(unit[i]));
    add(math.log(positive[i]));
    add(math.pow(positive[i], unit[i] * 3));
  }
  return hash.digest("hex");
}
