// exp, log and pow computed with IEEE arithmetic only, so every processor gives the same bits.
// exp and log are ported from FreeBSD msun (e_exp.c, e_log.c). Copyright (C) 1993 by Sun Microsystems, Inc.
// All rights reserved. Developed at SunSoft, a Sun Microsystems, Inc. business. Permission to use, copy,
// modify, and distribute this software is freely granted, provided that this notice is preserved.
// pow multiplies for small integer exponents and otherwise is exp(y·log x): relative error about
// |y·log x|·2^-52.
import { fromWords, high, low, scale } from "./words.js";

const P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05,
  P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08;
const ln2Hi = 6.93147180369123816490e-01, ln2Lo = 1.90821492927058770002e-10,
  invLn2 = 1.44269504088896338700e+00;
const Lg1 = 6.666666666666735130e-01, Lg2 = 3.999999999940941908e-01, Lg3 = 2.857142874366239149e-01,
  Lg4 = 2.222219843214978396e-01, Lg5 = 1.818357216161805012e-01, Lg6 = 1.531383769920937332e-01,
  Lg7 = 1.479819860511658591e-01;

export function exp(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x > 7.09782712893383973096e+02) return Infinity;
  if (x < -7.45133219101941108420e+02) return 0;
  const a = Math.abs(x);
  if (a < 3.725290298461914e-9) return 1 + x;
  let hi = x, lo = 0, k = 0;
  if (a > 0.5 * ln2Hi) {
    if (a < 1.5 * ln2Hi) k = x < 0 ? -1 : 1;
    else k = Math.trunc(invLn2 * x + (x < 0 ? -0.5 : 0.5));
    hi = x - k * ln2Hi;
    lo = k * ln2Lo;
  }
  const r = hi - lo, t = r * r;
  const c = r - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1 - ((r * c) / (c - 2) - r);
  return scale(1 - ((lo - (r * c) / (2 - c)) - hi), k);
}

export function log(x: number): number {
  if (Number.isNaN(x) || x < 0) return NaN;
  if (x === 0) return -Infinity;
  if (x === Infinity) return x;
  let k = 0;
  if (x < 2.2250738585072014e-308) {
    k = -54;
    x *= 18014398509481984;
  }
  let hx = high(x);
  k += (hx >> 20) - 1023;
  hx &= 0x000fffff;
  const i = (hx + 0x95f64) & 0x100000;
  const f = fromWords(hx | (i ^ 0x3ff00000), low(x)) - 1;
  k += i >> 20;
  return k * ln2Hi + (fraction(f, hx) + k * ln2Lo);
}

/** log(1 + f) for the reduced mantissa f, whose high word fraction is hx. */
function fraction(f: number, hx: number): number {
  if ((0x000fffff & (2 + hx)) < 3) return f === 0 ? 0 : f - f * f * (0.5 - 0.33333333333333333 * f);
  const s = f / (2 + f), z = s * s, w = z * z;
  const R = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7))) + w * (Lg2 + w * (Lg4 + w * Lg6));
  if (((hx - 0x6147a) | (0x6b851 - hx)) > 0) {
    const hfsq = 0.5 * f * f;
    return f - (hfsq - s * (hfsq + R));
  }
  return f - s * (f - R);
}

function integerPower(x: number, n: number): number {
  let result = 1, base = x, e = Math.abs(n);
  while (e > 0) {
    if (e & 1) result *= base;
    base *= base;
    e >>>= 1;
  }
  return n < 0 ? 1 / result : result;
}

export function pow(x: number, y: number): number {
  if (y === 0) return 1;
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (y === Infinity || y === -Infinity) {
    const a = Math.abs(x);
    return a === 1 ? NaN : (a > 1) === (y > 0) ? Infinity : 0;
  }
  if (y === 2) return x * x;
  if (y === 0.5 && x === -Infinity) return Infinity;
  if (y === 0.5 && x >= 0) return Math.sqrt(x) + 0;
  if (Number.isInteger(y) && Math.abs(y) <= 64) return integerPower(x, y);
  if (x === 1) return 1;
  if (x === 0) return y > 0 ? 0 : Infinity;
  if (x < 0) return Number.isInteger(y) ? (Math.abs(y) % 2 === 1 ? -1 : 1) * exp(y * log(-x)) : NaN;
  return exp(y * log(x));
}
