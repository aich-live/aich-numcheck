// Expose the same diagnostics and line suppressions in flat config.
// The type-only import keeps ESLint optional for command-line use.
import type { Rule } from "eslint";
import { pkg } from "./functions.ts";
import { allowList, scan } from "./scan.ts";

const rule: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [{
      type: "object",
      properties: { allow: { type: "array" }, strict: { type: "boolean" } },
      additionalProperties: false,
    }],
  },
  create(context) {
    const { allow = [], strict = false } = context.options[0] ?? {};
    return {
      Program(node) {
        const source = context.sourceCode;
        for (const hit of scan(source.text, allowList(allow), strict)) {
          const loc = source.getLocFromIndex(hit.offset);
          context.report({ node, loc, message: "Use " + pkg(hit.name) + " for portable results" });
        }
      },
    };
  },
};

export default { rules: { "no-platform-math": rule } };
