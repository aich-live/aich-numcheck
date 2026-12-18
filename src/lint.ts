// Match direct native calls and exponentiation without executing source.
// Mask literals and comments while retaining original diagnostic offsets.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { mask } from "./mask.ts";
import { join } from "node:path";

export const names = ("sin cos tan atan asin acos exp log pow atan2 sinh expm1 log1p cbrt " +
  "cosh tanh asinh acosh atanh log2 log10 hypot").split(" ");
export const pkg = (name: string) => "@stdlib/math-base-special-" + (name === "log" ? "ln" : name);

export function allowList(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every(n => names.includes(n) || n === "**")) {
    throw new Error("Expected an allow array of function names or **");
  }
  return value;
}

const call = /\bMath\s*(?:(?:\?\.|\.)\s*(\w+)|(?:\?\.)?\s*\[\s*["'](\w+)["']\s*\])\s*(?:\?\.)?\s*\(/g;
const power = /(?<!\b\d[\da-fA-F_x]*n\s*)\*\*(?!=)/g;
const safe = /^\s*(\(\s*)?(?:2(?:\.0*)?|0?\.50*)(?![\w.])/;

function safePower(rhs: string) {
  const literal = safe.exec(rhs);
  if (!literal) return false;
  const rest = rhs.slice(literal[0].length).trimStart();
  if (!literal[1]) return !rest.startsWith("**");
  return rest.startsWith(")") && !rest.slice(1).trimStart().startsWith("**");
}

export function scan(source: string, allow: string[]) {
  const skip = new Set<number>();
  const lineAt = (offset: number) => source.slice(0, offset).split("\n").length;
  const code = mask(source, offset => {
    const standalone = !source.slice(source.lastIndexOf("\n", offset) + 1, offset).trim();
    skip.add(lineAt(offset) + Number(standalone));
  });
  const hits = [];
  for (const match of [...code.matchAll(call), ...code.matchAll(power)]) {
    const op = match[1] ?? match[2] ?? "**";
    if (allow.includes(op)) continue;
    if (op === "**") {
      if (safePower(code.slice(match.index + 2))) continue;
    } else if (!names.includes(op)) continue;
    const line = lineAt(match.index);
    if (!skip.has(line)) hits.push({ line, offset: match.index, name: op === "**" ? "pow" : op });
  }
  return hits.sort((a, b) => a.offset - b.offset);
}

function* files(path: string): Generator<string> {
  if (statSync(path).isFile()) {
    yield path;
    return;
  }
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isDirectory() && !["node_modules", ".git"].includes(entry.name)) yield* files(child);
    if (entry.isFile() && /\.[cm]?[jt]sx?$/.test(entry.name)) yield child;
  }
}

export function lint(paths: string[], config?: string) {
  if (!paths.length) throw new Error("Usage: numcheck lint <paths...>");
  const file = config ?? "numcheck.json";
  const allow = config || existsSync(file) ? allowList(JSON.parse(readFileSync(file, "utf8")).allow) : [];
  for (const path of paths.flatMap(p => [...files(p)])) {
    const source = readFileSync(path, "utf8");
    const lines = source.split("\n");
    for (const { line, name } of scan(source, allow)) {
      console.log(path + ":" + line + ": " + lines[line - 1].trim() + " → " + pkg(name));
      process.exitCode = 1;
    }
  }
}
