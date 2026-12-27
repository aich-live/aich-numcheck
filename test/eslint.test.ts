// Exercise the package subpath through ESLint's flat RuleTester.
// Register the test cases with the repository runner.
import { RuleTester } from "eslint";
import { describe, it } from "vitest";
import plugin from "aich-numcheck/eslint";

RuleTester.describe = describe;
RuleTester.it = it;
new RuleTester().run("no-platform-math", plugin.rules["no-platform-math"], {
  valid: [
    "Math.cbrt(x) + Math.tanh(x) + Math.log2(x) + Math.hypot(x,y)",
    "x ** 2 + x ** 0.5",
    "x ** (2)",
    "/Math.sin(x)/",
    "Math.sin(x) // numcheck-allow: visual only",
    { code: "Math.cos(x)", options: [{ allow: ["cos"] }] },
  ],
  invalid: [
    {
      code: "const text = 'α\\\r\nMath.sin(a)'; Math.cos(b);",
      errors: [{ message: /special-cos/, line: 2, column: 15 }],
    },
    {
      code: "// note\rMath.sin(x);\u2028Math.log(y);\u2029Math.exp(z)",
      errors: [
        { message: /special-sin/, line: 2, column: 1 },
        { message: /special-ln/, line: 3, column: 1 },
        { message: /special-exp/, line: 4, column: 1 },
      ],
    },
    {
      code: "Math.cbrt(x) + Math.tanh(x) + Math.log2(x) + Math.hypot(x,y) + Math.sin(x) + x ** y",
      options: [{ strict: true }],
      errors: 6,
    },
    { code: "`a ${Math.sin(x)}`", errors: [{ message: /special-sin/ }] },
    { code: "Math[\"log\"](x)", errors: [{ message: /special-ln/ }] },
    { code: "Math?.atan2(y,x)", errors: [{ message: /@stdlib\/math-base-special-atan2/ }] },
    { code: "x ** 2 ** y", errors: [{ message: /special-pow/ }, { message: /special-pow/ }] },
    { code: "Math.log(x)", errors: [{ message: /special-ln/ }] },
    {
      code: "a=b+c;".repeat(100) + "Math.sin(x)",
      errors: [{ message: "Use @stdlib/math-base-special-sin for portable results", line: 1, column: 601 }],
    },
  ],
});
