// IEEE 754 word access for the libm ports: the high and low 32 bits of a double, and powers of two.
const view = new DataView(new ArrayBuffer(8));

/** The sign, exponent and top mantissa bits, as a signed 32-bit integer. */
export function high(x: number): number {
  view.setFloat64(0, x);
  return view.getInt32(0);
}

export function low(x: number): number {
  view.setFloat64(0, x);
  return view.getUint32(4);
}

export function fromWords(hi: number, lo: number): number {
  view.setInt32(0, hi | 0);
  view.setUint32(4, lo >>> 0);
  return view.getFloat64(0);
}

/** y × 2^k without a call into the platform's pow. */
export function scale(y: number, k: number): number {
  const two = (n: number): number => fromWords((n + 1023) << 20, 0);
  if (k > 1023) return y * two(1023) * two(k - 1023);
  if (k < -1022) return y * two(k + 1000) * two(-1000);
  return y * two(k);
}
