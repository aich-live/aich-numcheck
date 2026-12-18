// Exercise the package subpath through ESLint's flat RuleTester.
// Register the test cases with the repository runner.
import { RuleTester } from "eslint";
import { describe, it } from "vitest";
import plugin from "aich-numcheck/eslint";

RuleTester.describe = describe;
RuleTester.it = it;
new RuleTester().run("no-platform-math", plugin.rules["no-platform-math"], {
  valid: [
    "x ** 2 + x ** 0.5",
    "x ** (2)",
    "/Math.sin(x)/",
    "Math.sin(x) // numcheck-allow: visual only",
    { code: "Math.cos(x)", options: [{ allow: ["cos"] }] },
  ],
  invalid: [
    { code: "`a ${Math.sin(x)}`", errors: [{ message: /special-sin/ }] },
    { code: "Math[\"log\"](x)", errors: [{ message: /special-ln/ }] },
    { code: "Math?.atan2(y,x)", errors: [{ message: /@stdlib\/math-base-special-atan2/ }] },
    { code: "x ** 2 ** y", errors: [{ message: /special-pow/ }, { message: /special-pow/ }] },
    { code: "Math.log(x)", errors: [{ message: /special-ln/ }] },
  ],
});
