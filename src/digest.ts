// Record both sides of each evaluation to diagnose input drift.
// Compare raw words, including the sign of zero and NaN payloads.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { bits, hash, inputs } from "./sweep.ts";

interface Baseline {
  sha256: string;
  inputs: string[];
  outputs: string[];
}

function verify(file: string, actual: Baseline, samples: number[]) {
  const expected: Baseline = JSON.parse(readFileSync(file, "utf8"));
  let failures = 0;
  for (let i = 0; i < actual.inputs.length || i < expected.inputs.length; i++) {
    if (actual.inputs[i] === expected.inputs[i] && actual.outputs[i] === expected.outputs[i]) continue;
    console.error("index", i, "input", samples[i], actual.inputs[i], "expected input", expected.inputs[i],
      "expected output", expected.outputs[i], "actual output", actual.outputs[i]);
    if (++failures === 5) break;
  }
  if (failures || expected.sha256 !== actual.sha256 || expected.outputs.length !== actual.outputs.length) {
    console.error("Digest mismatch, expected", expected.sha256, "received", actual.sha256);
    process.exitCode = 1;
  }
}

export async function digest(path: string, options: Record<string, string>) {
  if (!options.export || !options.inputs || (options.record && options.verify)) {
    throw new Error("numcheck digest <module> --export <name> --inputs <spec> [--record|--verify file]");
  }
  const samples = inputs(JSON.parse(readFileSync(options.inputs, "utf8")));
  const fn = (await import(pathToFileURL(path).href))[options.export];
  if (typeof fn !== "function") throw new Error("Missing numeric export " + options.export);
  const outputs = samples.map(x => {
    const y = fn(x);
    if (typeof y !== "number") throw new Error("Expected a numeric result");
    return bits(y);
  });
  const result = { sha256: hash(outputs), inputs: samples.map(bits), outputs };
  console.log(result.sha256);
  if (options.record) writeFileSync(options.record, JSON.stringify(result) + "\n");
  if (options.verify) verify(options.verify, result, samples);
}
