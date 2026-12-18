#!/usr/bin/env node
// Resolve command options before loading numeric modules.
// Keep reference implementations off the lint path.
import { parseArgs } from "node:util";
import { lint } from "../dist/lint.js";

try {
  const [command, ...args] = process.argv.slice(2);
  const { positionals, values } = parseArgs({
    args, allowPositionals: true,
    options: Object.fromEntries(["config", "export", "inputs", "record", "verify"]
      .map(k => [k, { type: "string" }])),
  });
  if (command === "lint") lint(positionals, values.config);
  else if (command === "digest" && positionals.length === 1) {
    await (await import("../dist/digest.js")).digest(positionals[0], values);
  } else if (command === "survey") {
    (await import("../dist/survey.js")).survey();
  } else throw new Error("Usage: numcheck lint|digest|survey");
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
