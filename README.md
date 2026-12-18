# aich-numcheck

A one-bit change can give a content-addressed output a new identifier, change a geometry export,
diverge a lockstep simulation or break a golden-file test. Some JavaScript Math functions can produce
different binary64 results across platforms or runtime versions. See the [measurements](docs/measurements.md).

Install with `npm install -D aich-numcheck` on Node.js 22 or newer. The tools use ESM.

## Find platform-dependent operations

```sh
npx numcheck lint src examples/square.mjs
```

The checker scans JS and TS files recursively, skipping node_modules and .git. It reports direct
Math calls and general exponentiation with the source line and suggested package. Literal powers
2 and 0.5 are allowed. Exit codes are 0 for clean, 1 for findings and 2 for usage or file errors.
This source scan cannot resolve aliases or local bindings.

By default, both lint tools flag `**` with the exceptions above and the 18 Math functions whose
digests differed in the [survey](docs/measurements.md#numcheck-survey-results). For code that also
runs in other engines, use `numcheck lint --strict src` or set `{ strict: true }` in the ESLint
rule options. Strict mode covers all 22 implementation-approximated Math functions, adding
`cbrt`, `tanh`, `log2` and `hypot`.

| Operation | Replace with |
| --- | --- |
| Math.sin | @stdlib/math-base-special-sin |
| Math.atan2 | @stdlib/math-base-special-atan2 |
| Math.log | @stdlib/math-base-special-ln |
| Math.pow or ** | @stdlib/math-base-special-pow |
| Math.expm1 | @stdlib/math-base-special-expm1 |

Install the relevant stdlib packages directly and import their default functions. Check arity
when replacing variadic operations such as Math.hypot with the two-argument reference.

Append `// numcheck-allow: display rounding only` to a line or put it directly above.
For project exceptions use `numcheck.json` in the working directory or `--config path.json`.
For example, `{"allow":["sin","**"]}` permits Math.sin and exponentiation.

With ESLint 9 or newer, add this flat configuration and configure a parser for TypeScript as needed.

```js
import numcheck from "aich-numcheck/eslint";

export default [{
  plugins: { numcheck },
  rules: { "numcheck/no-platform-math": ["error", { allow: [] }] },
}];
```

## Compare output bits

```sh
npx numcheck digest examples/square.mjs --export square --inputs examples/inputs.json --record base.json
npx numcheck digest examples/square.mjs --export square --inputs examples/inputs.json --verify base.json
```

Use a trusted Node-importable module with a synchronous unary numeric export. A specification such as
`{"ranges":[{"start":-4,"step":1,"count":9,"divisor":4}],"values":[10]}` evaluates
`(start + i * step) / divisor` for i from zero through count minus one. Grid components and integer
intermediates must be safe integers. The divisor defaults to 1 and must be a positive power of two.
Ranges run in order, followed by optional finite values and then both signs of zero, the smallest
subnormal, infinity, NaN, ±1e100 and ±Number.MAX_VALUE. Use `{}` for just the special cases.

The digest hashes consecutive big-endian binary64 output words with SHA-256. A baseline stores
input and output words as hex. Verification exits 1 on drift and shows up to five differences.
An equal digest covers only the sampled inputs. Keep module logging off stdout.

The reusable [workflow](.github/workflows/reproducibility.yml) takes `module`, `export` and `inputs`
as strings. It runs npm ci, builds if configured and compares four artifacts. See the
[example call](.github/workflows/ci.yml). External callers need a locked installation of aich-numcheck.

## Survey the current runtime

`npx numcheck survey` prints one JSON line and one Markdown row. Each entry gives the native digest
and maximum distance in units in the last place (ULPs) from the stdlib reference. The row uses
12 hexadecimal digest characters followed by a slash and the maximum distance.

Use `npx numcheck survey --json` for just the JSON line or `npx numcheck survey --markdown`
for just the Markdown row. Run `numcheck --help` or `numcheck <command> --help` for usage.

## License

MIT OR Apache-2.0
