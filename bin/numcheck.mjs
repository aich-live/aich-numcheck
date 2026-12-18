#!/usr/bin/env node
// Resolve command options before loading numeric modules.
// Keep reference implementations off the lint path.
import { parseArgs } from "node:util";

const usage = {
  lint: "lint [--strict] [--config file] <paths...>",
  digest: "digest <module> --export <name> --inputs <spec> [--record file | --verify file]",
  survey: "survey [--json | --markdown]",
};

function help(commands) {
  for (const command of commands) console.log("Usage: numcheck " + command);
}

async function main(command, ...args) {
  if (command === "--help") return help(Object.values(usage));
  if (!Object.hasOwn(usage, command)) throw new Error("Usage: numcheck lint|digest|survey");
  const options = {
    lint: { config: { type: "string" }, strict: { type: "boolean" } },
    digest: Object.fromEntries(["export", "inputs", "record", "verify"].map(k => [k, { type: "string" }])),
    survey: { json: { type: "boolean" }, markdown: { type: "boolean" } },
  };
  const { positionals, values } = parseArgs({
    args, allowPositionals: true,
    options: { ...options[command], help: { type: "boolean" } },
  });
  if (values.help) return help([usage[command]]);
  if (command === "lint") {
    return (await import("../dist/lint.js")).lint(positionals, values.config, values.strict);
  }
  if (command === "digest" && positionals.length === 1) {
    return (await import("../dist/digest.js")).digest(positionals[0], values);
  }
  if (command === "survey" && !positionals.length && !(values.json && values.markdown)) {
    const format = values.json ? "json" : values.markdown ? "markdown" : "both";
    return (await import("../dist/survey.js")).survey(format);
  }
  throw new Error("Usage: numcheck " + usage[command]);
}

try {
  await main(...process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
