// Compare both implementations using identical inputs.
// Record the runtime and architecture alongside each pair of digests.
import libm from "@aich-live/libm";
import { inputs, digest } from "./sweep.mjs";

const samples = inputs(libm);
console.log("arch", process.arch, "platform", process.platform);
console.log("Node", process.version, "V8", process.versions.v8);
console.log("Math", digest(Math, samples));
console.log("libm", digest(libm, samples));
