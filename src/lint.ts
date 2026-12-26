// Read files for the command-line checker.
// Keep filesystem access separate from the browser scanner.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { excerpts } from "./excerpt.ts";
import { pkg } from "./functions.ts";
import { allowList, scan } from "./scan.ts";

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

export function lint(paths: string[], config?: string, strict = false) {
  if (!paths.length) throw new Error("Usage: numcheck lint <paths...>");
  const file = config ?? "numcheck.json";
  const allow = config || existsSync(file) ? allowList(JSON.parse(readFileSync(file, "utf8")).allow) : [];
  for (const path of paths.flatMap(p => [...files(p)])) {
    const source = readFileSync(path, "utf8");
    const excerpt = excerpts(source);
    for (const { line, offset, name } of scan(source, allow, strict)) {
      console.log(path + ":" + line + ": " + excerpt(offset) + " → " + pkg(name));
      process.exitCode = 1;
    }
  }
}
