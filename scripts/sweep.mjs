// Inspect an input specification before comparing runtimes.
// Emit each binary64 input as a big-endian hexadecimal word.
import { readFileSync } from "node:fs";
import { bits, inputs } from "../dist/sweep.js";

console.log(JSON.stringify(inputs(JSON.parse(readFileSync(process.argv[2], "utf8"))).map(bits)));
