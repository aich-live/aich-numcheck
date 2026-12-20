// Match direct native calls and exponentiation without executing source.
// Mask literals and comments while retaining original diagnostic offsets.
import { mask } from "./mask.ts";
import { flagged, names } from "./functions.ts";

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

export function scan(source: string, allow: string[], strict = false) {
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
    } else if (!flagged(op, strict)) continue;
    const line = lineAt(match.index);
    if (!skip.has(line)) hits.push({ line, offset: match.index, name: op === "**" ? "pow" : op });
  }
  return hits.sort((a, b) => a.offset - b.offset);
}
