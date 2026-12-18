// ESM entry point for the binary64 math routines.
// The default object and named exports share the same functions.
import { acos, asin, atan, atan2 } from "./arc.js";
import { exp, log, pow } from "./power.js";
import { cos, sin, tan } from "./trig.js";

export { sin, cos, tan, asin, acos, atan, atan2, exp, log, pow };

const libm = { sin, cos, tan, asin, acos, atan, atan2, exp, log, pow } as const;
export default libm;
