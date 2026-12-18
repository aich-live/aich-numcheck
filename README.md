# @aich-live/libm

Ten math functions for reproducible JavaScript and TypeScript calculations. The FreeBSD msun ports
use IEEE 754 binary64 arithmetic, explicit word operations and fixed polynomial coefficients.
They avoid native transcendental calls and keep the order of operations fixed.

This matters when geometry must regenerate the same coordinates, when a content address depends
on every byte of a result, or when a lockstep simulation feeds each step into the next.

## API

Install with `npm install @aich-live/libm`. The package ships ESM and TypeScript declarations,
requires Node.js 22 or newer and has no runtime dependencies.

```js
import libm, { sin, atan2 } from "@aich-live/libm";

const angle = atan2(3, 4);
const point = [libm.cos(angle), sin(angle)];
```

All arguments and results are numbers. The default object contains the same ten named functions.

- `sin(x)`, `cos(x)` and `tan(x)` take radians.
- `asin(x)` and `acos(x)` take values in [−1, 1]. They and `atan(x)` return radians.
- `atan2(y, x)` returns the signed angle from the positive x-axis in radians.
- `exp(x)` computes e raised to x. `log(x)` is the natural logarithm.
- `pow(x, y)` raises x to the power y.

## Accuracy

The tests measure distance in representable binary64 steps (ULPs) from native Math on 20,000
deterministic samples per function. Observations below are from Node.js 26.9.0 on macOS arm64.
The limits apply to these samples. Native results serve as a comparison, with no assumption of
correct rounding.

| Function | Maximum observed ULPs | Test limit in ULPs |
| --- | ---: | ---: |
| sin | 1 | 1 |
| cos | 1 | 1 |
| tan | 2 | 2 |
| asin | 2 | 2 |
| acos | 1 | 2 |
| atan | 1 | 1 |
| atan2 | 1 | 1 |
| exp | 1 | 1 |
| log | 1 | 1 |
| pow | 55 | 64 |

Angle samples have magnitude below 10,000. The exp test takes their remainder modulo 700.
The inverse sine and cosine tests use [−1, 1], and atan2 pairs angles with those samples.
Log inputs span 10⁻¹⁰ to 10¹⁰. The pow test takes those inputs modulo 50 and exponents in [−3, 3].
It also checks relative error below 10⁻¹³. General powers use exp and log, so errors can grow
with the magnitude of the exponent.

For angles larger than about 1.647 million radians in magnitude, reduction first takes the
remainder modulo the binary64 approximation of 2π. This can lose most of the phase information.
The huge-angle tests check that reduction behavior separately.

## Check for native math

```sh
npx @aich-live/libm check src examples
```

The no-native-math checker walks JavaScript and TypeScript directories, including JSX and TSX,
skipping node_modules, .git and symbolic links inside the tree. It prints the file, line number
and source line for direct Math calls to the ten functions above, hyperbolic functions and their
inverses, expm1, log1p, log2, log10, cbrt and hypot. It also reports `**` except for literal
exponents `2` and `0.5` and decimal BigInt literal bases.

Exit status is 0 for clean input, 1 for findings and 2 for usage or file errors. The regex scan
is approximate. It skips comments and strings including template substitutions, cannot resolve
aliases or computed properties, and may flag shadowed names or complex expressions.

## Cross-platform evidence

Run `npm ci && npm test && npm run build`, then `node scripts/compare.mjs`.
Record each run below. Both implementations receive the same inputs generated with the ported pow.
The digest covers 200,000 big-endian binary64 results in the order in `scripts/sweep.mjs`.
For the digest, sin, cos, tan, atan and exp use angles modulo 700. Pow uses the full positive base.
A matching digest establishes agreement on this sweep only.

Pinned libm SHA-256 is `13105ecc6f7f57dcfa9d21a614c0973f0bd01893cd8e2c4c3a32a4c7e533611e`.

| Architecture | Platform | Node | V8 | Math SHA-256 | libm SHA-256 |
| --- | --- | --- | --- | --- | --- |
| arm64 | pending | — | — | — | — |
| x64 (x86_64) | pending | — | — | — | — |

## License

MIT OR Apache-2.0, at your option. See [LICENSE-MIT](LICENSE-MIT), [LICENSE-APACHE](LICENSE-APACHE)
and [NOTICE](NOTICE) for the preserved Sun Microsystems notices.
