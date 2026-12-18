// Compare native and reference results at identical input coordinates.
// Order binary64 words by magnitude on each side of zero.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { names, pkg } from "./functions.ts";
import { randomUnit, word } from "./sweep.ts";

function rank(x: number) {
  const magnitude = word(Math.abs(x)).readBigUInt64BE();
  return x < 0 ? -magnitude : magnitude;
}

export function distance(x: number, y: number) {
  if (Number.isNaN(x) && Number.isNaN(y)) return 0n;
  if (Number.isNaN(x) || Number.isNaN(y)) throw new Error("NaN disagreement");
  const delta = rank(x) - rank(y);
  return delta < 0n ? -delta : delta;
}

function argument(name: string, unit: number) {
  switch (name) {
    case "asin": case "acos": case "atanh": case "log1p": return unit;
    case "log": case "log2": case "log10": case "pow": return unit + 1;
    case "acosh": return unit + 2;
    default: return unit * 512;
  }
}

const require = createRequire(import.meta.url);
const count = 200000;

function measure(name: string) {
  const native = Reflect.get(Math, name) as (x: number, y: number) => number;
  const reference = require(pkg(name)) as typeof native;
  const random = randomUnit();
  const hash = createHash("sha256");
  let max = 0n;
  for (let i = 0; i < count; i++) {
    const x = argument(name, random() * 2 - 1);
    const y = random() * 6 - 3;
    const actual = native(x, y);
    hash.update(word(actual));
    const ulps = distance(actual, reference(x, y));
    if (ulps > max) max = ulps;
  }
  return { name, digest: hash.digest("hex"), maxUlp: max.toString() };
}

export function survey(format: "json" | "markdown" | "both" = "both") {
  const runtime = [process.platform, process.arch, process.version, process.versions.v8].join(" ");
  const results = names.map(measure);
  if (format !== "markdown") console.log(JSON.stringify({ runtime, count, results }));
  if (format === "json") return;
  const cells = results.map(r => r.name + " " + r.digest.slice(0, 12) + "/" + r.maxUlp);
  console.log("| " + runtime + " | " + cells.join(", ") + " |");
}
