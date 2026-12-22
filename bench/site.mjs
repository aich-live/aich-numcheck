// Measure warm in-memory scans of the unedited geometry example.
// Exclude file loading, worker communication and rendering.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { cpus, release } from "node:os"
import { scan } from "../dist/scan.js"

const source = readFileSync(new URL("../site/geometry.js", import.meta.url), "utf8").trimEnd()
assert.equal(source.split("\n").length, 150)
const modes = [false, true]
const samples = [[], []]
const expected = modes.map(strict => scan(source, [], strict))
assert.ok(expected[0].length > 0)
assert.ok(expected[1].length > expected[0].length)

function measure(index, duration) {
  const strict = modes[index]
  const start = performance.now()
  let scans = 0
  let findings = 0
  let elapsed
  do {
    findings += scan(source, [], strict).length
    scans++
    elapsed = performance.now() - start
  } while (elapsed < duration)
  assert.equal(findings, scans * expected[index].length)
  return scans * 1000 / elapsed
}

for (const index of modes.keys()) measure(index, 1000)
for (let round = 0; round < 9; round++) {
  for (const index of round % 2 ? [1, 0] : [0, 1]) {
    samples[index].push(measure(index, 3000))
  }
}

const machine = [cpus()[0].model.trim(), process.platform, release(), process.arch].join(" ")
console.log(`Machine: ${machine}. Runtime: Node ${process.version}, V8 ${process.versions.v8}.\n`)
console.log("Median of nine three-second batches per mode after one second of warm-up per mode.\n")
console.log("| Mode | Findings | Median scans/s |")
console.log("| --- | ---: | ---: |")
for (const [index, label] of ["Default", "Strict"].entries()) {
  const median = samples[index].sort((a, b) => a - b)[4]
  console.log(`| ${label} | ${expected[index].length} | ${median.toFixed(1)} |`)
}
