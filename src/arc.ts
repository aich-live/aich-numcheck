// atan, atan2, asin and acos computed with IEEE arithmetic only, so every processor gives the same bits.
// atan and atan2 are ported from FreeBSD msun (s_atan.c, e_atan2.c). Copyright (C) 1993 by Sun Microsystems,
// Inc. All rights reserved. Developed at SunSoft, a Sun Microsystems, Inc. business. Permission to use, copy,
// modify, and distribute this software is freely granted, provided that this notice is preserved.
// asin and acos go through atan2 and the exact square root.
import { high } from "./words.js";

const atanhi = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01,
  1.57079632679489655800e+00];
const atanlo = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17,
  6.12323399573676603587e-17];
const aT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01,
  -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02,
  6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02,
  -3.65315727442169155270e-02, 1.62858201153657823623e-02] as const;
const pi = 3.1415926535897931160e+00, piLo = 1.2246467991473531772e-16, halfPi = 1.5707963267948965580e+00;
const quarterPi = 7.8539816339744827900e-01;

/** The reduction interval of |x| and the reduced argument. */
function reduced(a: number): [number, number] {
  if (a < 0.4375) return [-1, a];
  if (a < 0.6875) return [0, (2 * a - 1) / (2 + a)];
  if (a < 1.1875) return [1, (a - 1) / (a + 1)];
  if (a < 2.4375) return [2, (a - 1.5) / (1 + 1.5 * a)];
  return [3, -1 / a];
}

export function atan(x: number): number {
  if (Number.isNaN(x)) return NaN;
  const a = Math.abs(x);
  if (a >= 7.37869762948382064640e+19) return x > 0 ? atanhi[3]! + atanlo[3]! : -atanhi[3]! - atanlo[3]!;
  if (a < 7.450580596923828125e-9) return x;
  const [id, t] = reduced(a);
  const z = t * t, w = z * z;
  const s1 = z * (aT[0] + w * (aT[2] + w * (aT[4] + w * (aT[6] + w * (aT[8] + w * aT[10])))));
  const s2 = w * (aT[1] + w * (aT[3] + w * (aT[5] + w * (aT[7] + w * aT[9]))));
  if (id < 0) return x - x * (s1 + s2);
  const r = atanhi[id]! - ((t * (s1 + s2) - atanlo[id]!) - t);
  return x < 0 ? -r : r;
}

const negative = (value: number): boolean => value < 0 || Object.is(value, -0);

/** The quadrant answer for a zero or infinite input; undefined when atan of the ratio decides. */
function edge(y: number, x: number, m: number): number | undefined {
  if (y === 0) return m === 0 || m === 1 ? y : m === 2 ? pi : -pi;
  if (x === 0) return m & 1 ? -halfPi : halfPi;
  if (!Number.isFinite(x)) {
    if (!Number.isFinite(y)) return [quarterPi, -quarterPi, 3 * quarterPi, -3 * quarterPi][m]!;
    return [0, -0, pi, -pi][m]!;
  }
  if (!Number.isFinite(y)) return m & 1 ? -halfPi : halfPi;
  return undefined;
}

export function atan2(y: number, x: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x === 1) return atan(y);
  let m = (negative(y) ? 1 : 0) | (negative(x) ? 2 : 0);
  const special = edge(y, x, m);
  if (special !== undefined) return special;
  const k = ((high(y) >> 20) & 0x7ff) - ((high(x) >> 20) & 0x7ff);
  let z: number;
  if (k > 60) {
    z = halfPi + 0.5 * piLo;
    m &= 1;
  } else if (negative(x) && k < -60) z = 0;
  else z = atan(Math.abs(y / x));
  return m === 0 ? z : m === 1 ? -z : m === 2 ? pi - (z - piLo) : (z - piLo) - pi;
}

export function asin(x: number): number {
  if (!(Math.abs(x) <= 1)) return NaN;
  return atan2(x, Math.sqrt((1 - x) * (1 + x)));
}

export function acos(x: number): number {
  if (!(Math.abs(x) <= 1)) return NaN;
  return atan2(Math.sqrt((1 - x) * (1 + x)), x);
}
