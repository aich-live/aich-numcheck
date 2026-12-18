// Platform-independent replacements for the Math functions V8 computes in compiled C++ (whose last digit
// differs between arm64 and x86_64 and between Node versions). Model geometry uses these, so a published
// scene has the same bytes on every machine; sqrt and hypot are exact or portable and stay on Math.
import { acos, asin, atan, atan2 } from "./arc.js";
import { exp, log, pow } from "./power.js";
import { cos, sin, tan } from "./trig.js";

export const libm = { sin, cos, tan, asin, acos, atan, atan2, exp, log, pow } as const;
