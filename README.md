# aich-numcheck

Find JavaScript operations that can vary across machines and compare numeric results bit for bit.

[![CI][ci-badge]][ci]
[![License][license-badge]](#license)

[ci-badge]: https://github.com/aich-live/aich-numcheck/actions/workflows/ci.yml/badge.svg
[ci]: https://github.com/aich-live/aich-numcheck/actions/workflows/ci.yml
[license-badge]: https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue

[![Source file with the operations that can differ between machines marked](https://raw.githubusercontent.com/aich-live/aich-numcheck/main/docs/demo.webp)](https://numcheck.aich.live)

**[Live demo](https://numcheck.aich.live)** · [Guide](https://numcheck.aich.live/guide) · [Examples](https://numcheck.aich.live/examples) · [API](https://numcheck.aich.live/api) · [Validation](https://numcheck.aich.live/validation)

**Speed:** 10,129 scans per second of a 150-line module. [Conditions and more figures](#performance)

## Why use it

<!-- #region why -->
- Find calls worth reviewing before comparing builds. In the [Node 22 survey][measurements],
  18 of 22 Math functions produced different output digests on macOS arm64 and Linux x64.
- Get the line and suggested replacement package in ESLint or at the command line.
  The scanner skips literal squares and square roots such as `x ** 2` and `x ** 0.5`.
- Keep exceptions narrow. Allow one operation by name or annotate a line with `// numcheck-allow:`
  followed by a reason.
- Verify saved outputs bit for bit, including the sign of zero. A mismatch shows up to five
  differing samples.

The scanner cannot resolve aliases or shadowed names.
<!-- #endregion why -->

## Performance

<!-- #region performance -->
One scan reads the [150-line geometry module][geometry] from memory without executing it.
Default mode checks the functions whose survey digests differed. Strict mode checks all 22.
Both flag general exponentiation.

| Mode | Findings | Median scans/s |
| --- | ---: | ---: |
| Default | 14 | 10,129 |
| Strict | 16 | 10,199 |

Machine: Intel Xeon Platinum 8255C at 2.50 GHz (Linux x64). Runtime: Node.js v22.23.4.
The [benchmark][benchmark] takes the median of nine three-second batches per mode after
one second of warm-up per mode. Timing excludes file loading, worker messages and rendering.
<!-- #endregion performance -->

## Install

<!-- #region install -->
Use Node.js 22 or later. Install from GitHub with `npm install -D github:aich-live/aich-numcheck`.
The CLI works without ESLint. For the example below, also run `npm install -D eslint@^9`.
<!-- #endregion install -->

The tools use ES modules. CI covers Linux x64 and arm64, macOS and Windows.
The plugin requires ESLint 9 or later. [Try a snippet](https://numcheck.aich.live/examples.html).

## Quick start

<!-- #region quick -->
Save this as `check.mjs` and run `node check.mjs`. The scanner reports the sine call on line 2.

```js
import { Linter } from "eslint";
import numcheck from "aich-numcheck/eslint";

const config = {
  plugins: { numcheck },
  rules: { "numcheck/no-platform-math": "error" },
};
const code = "const angle = 0.25;\nconst y = Math.sin(angle);";
const findings = new Linter().verify(code, config);
for (const hit of findings) console.log(hit.line, hit.message);
```

```text
2 Use @stdlib/math-base-special-sin for portable results
```
<!-- #endregion quick -->

## API

<!-- #region api -->
The package exposes a CLI and one default plugin export. There are no named public types.
Use `numcheck --help` or `numcheck <command> --help`. Command errors exit with status 2.

### Scan files

    numcheck lint [--strict] [--config file] <paths...>

| Parameter | Unit | Meaning |
| --- | --- | --- |
| paths | files or directories | Scan recursively, skipping node_modules and .git |
| --strict | flag | Check all 22 functions, adding cbrt, tanh, log2 and hypot to the measured 18 |
| --config | JSON file | Override numcheck.json in the working directory |

Run `npx numcheck lint src`. Each finding prints the path, line number, source and suggested package.
The CLI and ESLint count CRLF as one line break and also recognize LF, CR, U+2028 and U+2029.
Of a source line above 120 characters it prints the 120 around the finding.
Exit status is 0 for clean files and 1 for findings. Missing paths and invalid allow lists fail.

Use `{"allow":["sin","**"]}` to permit sine and exponentiation.
Append `// numcheck-allow: display rounding only` to a line or place it directly above.
Both modes allow literal exponents 2 and 0.5. For `Math.log`, install
`@stdlib/math-base-special-ln` directly and use its default export.

### Check editor diagnostics

    import numcheck from "aich-numcheck/eslint"
    numcheck.rules["no-platform-math"].create(context)

| Parameter | Unit | Meaning |
| --- | --- | --- |
| context | ESLint rule context | Supplied by ESLint during linting |
| options[0].allow | names | Math function names or ** to skip, default empty |
| options[0].strict | boolean | Enable the full survey list, default false |

The rule returns a Program visitor that reports each location and replacement through ESLint.
Unknown allow names throw. Export the quick start config in a flat config array.
Configure a TypeScript parser for TypeScript files.

### Compare a numeric function

    numcheck digest <module> --export <name> --inputs <spec> [--record file | --verify file]

| Parameter | Unit | Meaning |
| --- | --- | --- |
| module | path | Trusted module that Node can import |
| --export | name | Synchronous function taking one number and returning a number |
| --inputs | JSON file | Ordered ranges followed by finite values |
| --record | path | Write a JSON baseline of input words, output words and digest |
| --verify | path | Compare against a saved baseline |

Each range yields `(start + i * step) / divisor` from index zero through `count - 1`.
Use safe integers for grid fields and intermediates. Count must be positive.
The divisor defaults to 1 and must be a positive power of two.
After the supplied samples, the tool appends both signs of zero, the smallest subnormal,
infinity, NaN (once), ±1e100 and ±Number.MAX_VALUE. Use `{}` for these 11 cases alone.

The command prints a SHA-256 hex digest of consecutive big-endian output words.
Keep module logging off stdout. A mismatch exits 1 and prints up to five differing samples.
Invalid grids, missing exports, nonnumeric results and simultaneous record and verify fail.

### Survey the runtime

    numcheck survey [--json | --markdown]

| Parameter | Unit | Meaning |
| --- | --- | --- |
| --json | flag | Print runtime, sample count and each name, digest and maximum ULP distance |
| --markdown | flag | Print a table row with 12 hex digest characters and maximum ULP distance |

By default both lines print. Selecting both flags fails. A NaN on only one side stops the survey.
Each function receives 200,000 seeded samples.
<!-- #endregion api -->

## Worked examples

<!-- #region worked -->
### Check a distance calculation

The [recorded survey][measurements] found matching digests for hypot.
Strict mode still checks it. Squaring a coordinate adds no finding.

```js
import { Linter } from "eslint";
import numcheck from "aich-numcheck/eslint";

for (const strict of [false, true]) {
  const hits = new Linter().verify("Math.hypot(x, y) + z ** 2", {
    plugins: { numcheck },
    rules: { "numcheck/no-platform-math": ["error", { strict }] },
  });
  console.log(strict, hits.length);
}
```

```text
false 0
true 1
```

### Record a baseline for squared offsets

Three offsets plus 11 special cases give 14 samples. The first result is
`(-1 / 2) ** 2 = 0.25`, encoded with binary exponent −2 and a zero fraction.

```js
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("numcheck.mjs", import.meta.resolve("aich-numcheck/eslint")));
const cwd = mkdtempSync(join(tmpdir(), "offsets-"));
try {
  writeFileSync(join(cwd, "offset.mjs"), "export const square = x => x * x");
  const ranges = [{ start: -1, step: 1, count: 3, divisor: 2 }];
  writeFileSync(join(cwd, "grid.json"), JSON.stringify({ ranges }));
  const args = [cli, "digest", "offset.mjs", "--export", "square", "--inputs", "grid.json"];
  execFileSync(process.execPath, [...args, "--record", "base.json"], { cwd });
  execFileSync(process.execPath, [...args, "--verify", "base.json"], { cwd });
  const { outputs } = JSON.parse(readFileSync(join(cwd, "base.json"), "utf8"));
  console.log(outputs.length, outputs[0]);
} finally {
  rmSync(cwd, { recursive: true });
}
```

```text
14 3fd0000000000000
```
<!-- #endregion worked -->

## Validation

<!-- #region validation -->
[CLI tests][cli-tests] check file traversal, exceptions and exit codes.
[Rule tests][rules] check ESLint diagnostics. [Digest tests][digest-tests] check exact grids,
signed zeros, changed functions and survey output. [Example tests][examples] compare stdout verbatim.

The [reusable workflow][workflow] takes module, export and inputs strings.
It compares four platform artifacts for the same function. External callers need a locked installation.
The [survey][measurements] found 18 of 22 native digests differed between macOS arm64
and Linux x64 on Node 22. The scanner uses that list even when run on another runtime.
<!-- #endregion validation -->

## Limits

<!-- #region limits -->
- Source scanning cannot resolve aliases or shadowed bindings.
- Digest verification covers only sampled inputs. Importing a module executes its code.
- A reference difference alone cannot establish which result is more accurate.
  Check arity before replacing a variadic function such as hypot with a two-argument reference.
<!-- #endregion limits -->

## Determinism and platforms

The survey compares Math functions from ECMA-262 (2025) §21.3.2 against stdlib references.
It reports differences in units in the last place (ULPs). Inputs have no prescribed physical units.
Digests cover IEEE 754-2019 §3.6 binary64 output words.

The survey restarts the same pseudorandom sequence for each function.
Native results can vary with the engine version even on the same hardware.
Compare raw words when a change to a single bit matters.

## Development

Run `npm ci`, then `npm run build` and `npm test`. Run just the examples after building with
`node --test test/examples.mjs`. Use `npm run site:dev` for a preview and `npm run site:build` for static HTML.

## License

MIT OR Apache-2.0. Copyright 2026 aich-live contributors.
The survey uses [stdlib](https://stdlib.io/) as its independent numerical reference.

<!-- #region sources -->
[geometry]: https://github.com/aich-live/aich-numcheck/blob/main/site/geometry.js
[benchmark]: https://github.com/aich-live/aich-numcheck/blob/main/bench/site.mjs
[measurements]: https://github.com/aich-live/aich-numcheck/blob/main/docs/measurements.md#numcheck-survey-results
[cli-tests]: https://github.com/aich-live/aich-numcheck/blob/main/test/check.test.ts
[rules]: https://github.com/aich-live/aich-numcheck/blob/main/test/eslint.test.ts
[digest-tests]: https://github.com/aich-live/aich-numcheck/blob/main/test/digest.test.ts
[examples]: https://github.com/aich-live/aich-numcheck/blob/main/test/examples.mjs
[workflow]: https://github.com/aich-live/aich-numcheck/blob/main/.github/workflows/reproducibility.yml
<!-- #endregion sources -->
