#!/usr/bin/env node
// Scan JavaScript and TypeScript source without loading project code.
// Keep offsets intact when masking comments and quoted strings.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ignored = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g;
const names = "a?sinh?|a?cosh?|a?tanh?|atan2|exp|expm1|log(?:1p|2|10)?|pow|cbrt|hypot";
const native = new RegExp("\\bMath\\s*\\??\\.\\s*(?:" + names + ")\\s*(?:\\?\\.)?\\s*\\(", "g");
const power = /(?<!\b\d[\d_]*n\s*)\*\*(?!=)(?!\s*(?:2|0\.5)(?![\w.]|\s*\*\*))/g;

function scan(path) {
  const source = readFileSync(path, "utf8");
  const code = source.replace(ignored, text => text.replace(/[^\n]/g, " "));
  const offsets = new Set();
  for (const pattern of [native, power]) {
    for (const match of code.matchAll(pattern)) offsets.add(match.index);
  }
  if (!offsets.size) return;
  const sorted = [...offsets].sort((a, b) => b - a);
  let end = 0;
  for (const [index, line] of source.split("\n").entries()) {
    end += line.length + 1;
    if (sorted.at(-1) < end) {
      console.log(path + ":" + (index + 1) + ": " + line.trim());
      process.exitCode = 1;
      while (sorted.at(-1) < end) sorted.pop();
    }
  }
}

function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && !["node_modules", ".git"].includes(entry.name)) walk(path);
    if (entry.isFile() && /\.[cm]?[jt]sx?$/.test(entry.name)) scan(path);
  }
}

const [command, ...directories] = process.argv.slice(2);
try {
  if (command !== "check" || !directories.length) throw new Error("Usage: libm check <dirs...>");
  for (const directory of directories) walk(directory);
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
