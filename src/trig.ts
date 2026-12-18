// sin, cos and tan computed with IEEE arithmetic only: every processor and Node version gives the same bits.
// Ported from FreeBSD msun (k_sin.c, k_cos.c, e_rem_pio2.c). Copyright (C) 1993 by Sun Microsystems, Inc.
// All rights reserved. Developed at SunSoft, a Sun Microsystems, Inc. business. Permission to use, copy,
// modify, and distribute this software is freely granted, provided that this notice is preserved.
import { high } from "./words.js";

const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04,
  S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05,
  C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
const invpio2 = 6.36619772367581382433e-01, pio2_1 = 1.57079632673412561417e+00,
  pio2_1t = 6.07710050650619224932e-11, pio2_2 = 6.07710050630396597660e-11,
  pio2_2t = 2.02226624879595063154e-21, pio2_3 = 2.02226624871116645580e-21,
  pio2_3t = 8.47842766036889956997e-32;
const pio4 = 7.85398163397448278999e-01, tiny = 7.450580596923828125e-9; // 2^-27

/** sin on [-π/4, π/4] of x + y, with y the tail of a reduced argument (none for an unreduced one). */
function kernelSin(x: number, y?: number): number {
  const z = x * x, w = z * z;
  const r = S2 + z * (S3 + z * S4) + z * w * (S5 + z * S6);
  const v = z * x;
  if (y === undefined) return x + v * (S1 + z * r);
  return x - ((z * (0.5 * y - v * r) - y) - v * S1);
}

function kernelCos(x: number, y: number): number {
  const z = x * x, w = z * z;
  const r = z * (C1 + z * (C2 + z * C3)) + w * w * (C4 + z * (C5 + z * C6));
  const hz = 0.5 * z, u = 1 - hz;
  return u + (((1 - u) - hz) + (z * r - x * y));
}

// Past 2^20·π/2 the three-part π/2 no longer reduces exactly. Geometry never gets there; such an argument
// is first taken modulo the double nearest 2π (an exact operation), which keeps it finite and portable.
const medium = 1.6470993291652855e+06;

/** x reduced by a multiple n of π/2 into the head and tail y0 + y1, with |y0| ≤ π/4. */
function reduce(input: number): { n: number; y0: number; y1: number } {
  const x = Math.abs(input) > medium ? input % (2 * Math.PI) : input;
  const fn = Math.round(x * invpio2);
  const n = ((fn % 4) + 4) % 4;
  let r = x - fn * pio2_1, w = fn * pio2_1t, y0 = r - w;
  const j = (high(x) >> 20) & 0x7ff;
  if (j - ((high(y0) >> 20) & 0x7ff) > 16) {
    let t = r;
    w = fn * pio2_2;
    r = t - w;
    w = fn * pio2_2t - ((t - r) - w);
    y0 = r - w;
    if (j - ((high(y0) >> 20) & 0x7ff) > 49) {
      t = r;
      w = fn * pio2_3;
      r = t - w;
      w = fn * pio2_3t - ((t - r) - w);
      y0 = r - w;
    }
  }
  return { n, y0, y1: (r - y0) - w };
}

export function sin(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (Math.abs(x) < tiny) return x;
  if (Math.abs(x) <= pio4) return kernelSin(x);
  const { n, y0, y1 } = reduce(x);
  return n === 0 ? kernelSin(y0, y1) : n === 1 ? kernelCos(y0, y1) : n === 2 ? -kernelSin(y0, y1) :
    -kernelCos(y0, y1);
}

export function cos(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (Math.abs(x) <= pio4) return kernelCos(x, 0);
  const { n, y0, y1 } = reduce(x);
  return n === 0 ? kernelCos(y0, y1) : n === 1 ? -kernelSin(y0, y1) : n === 2 ? -kernelCos(y0, y1) :
    kernelSin(y0, y1);
}

export function tan(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (Math.abs(x) < tiny) return x;
  if (Math.abs(x) <= pio4) return kernelSin(x) / kernelCos(x, 0);
  const { n, y0, y1 } = reduce(x);
  const s = kernelSin(y0, y1), c = kernelCos(y0, y1);
  return n % 2 ? -c / s : s / c;
}
