// Run the command on files with very long lines and strings.
// Check the printed piece of a line together with its ends.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

/** Exit status, error text and findings of a file, each as its line number and the printed source. */
function lint(source: string) {
  const root = mkdtempSync(join(tmpdir(), "numcheck-"));
  try {
    const path = join(root, "a.js");
    writeFileSync(path, source);
    const args = ["bin/numcheck.mjs", "lint", path];
    const { status, stdout, stderr } = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 1e9 });
    const found = stdout.split("\n").slice(0, -1).map(text => {
      const [, line, printed] = /^:(\d+): (.*) → @stdlib\/[\w-]+$/s.exec(text.slice(path.length)) ?? [];
      return { line: Number(line), printed };
    });
    return { status, stderr, found };
  } finally {
    rmSync(root, { recursive: true });
  }
}

const printed = (source: string) => lint(source).found.map(hit => hit.printed);

test("a file on one line prints a piece of the line with each finding", () => {
  const names = Array.from({ length: 100 }, (_, i) => "Math.sin(angle" + i + ")");
  const { status, found } = lint(names.map(name => name + ";" + "a=b+c;".repeat(330)).join(""));
  expect(status).toBe(1);
  expect(found.map(hit => hit.line)).toEqual(names.map(() => 1));
  expect(found.map(hit => /Math\.sin\(\w+\)/.exec(hit.printed)?.[0])).toEqual(names);
  expect(Math.max(...found.map(hit => hit.printed.length))).toBe(122);
});

test("signs mark what is left out at the start and at the end of a line", () => {
  const filler = "a=b+c;".repeat(100);
  const [first, middle, last] = printed("  Math.sin(x);" + filler + "Math.cos(x);" + filler + "y=x**z  ");
  expect(first).toBe(("Math.sin(x);" + filler).slice(0, 120) + "…");
  expect(middle).toBe("…" + filler.slice(-60) + ("Math.cos(x);" + filler).slice(0, 60) + "…");
  expect(last).toBe("…" + (filler + "y=x**z").slice(-120));
});

test("a line of up to 120 characters prints whole, without the blanks at its ends", () => {
  const line = "Math.sin(x);\t'" + "é".repeat(105) + "'";
  expect(line).toHaveLength(120);
  expect(printed("a\n" + "\t ".repeat(200) + line + " ".repeat(200) + "\r\nb")).toEqual([line]);
  expect(printed(line + ";")).toEqual([line + "…"]);
});

test.each([["a tab", "\t"], ["a character of two columns", "柱"], ["a character of two code units", "😀"]])(
  "%s at the cut stays whole", (_, character) => {
    for (const shift of ["", "a"]) {
      const source = "'" + character.repeat(200) + shift + "';Math.sin(x);'" + shift + character.repeat(200) + "'";
      const [piece] = printed(source);
      expect(piece).toMatch(/^….*Math\.sin\(x\).*…$/s);
      expect(piece).not.toContain("\ufffd");
      expect(source).toContain(piece.slice(1, -1));
      expect(piece.length).toBeGreaterThanOrEqual(120);
    }
  });

// The engine keeps a place to return to for each character that a repeated choice reads, up to 2 ** 23.
test.each([
  ["letters", "a".repeat(9e6)],
  ["signs", "+ ".repeat(45e5)],
  ["escaped quotes", "\\'".repeat(9e6)],
])("a string of nine million %s is read", (_, text) => {
  for (const source of ["a='" + text + "';Math.sin(x)", "a[\"" + text + "\"];Math.sin(x)"]) {
    const { status, stderr, found } = lint(source);
    expect({ status, stderr }).toEqual({ status: 1, stderr: "" });
    expect(found).toHaveLength(1);
    expect(found[0].printed.endsWith("Math.sin(x)")).toBe(true);
  }
}, 60000);

test("a string of nine million characters without an end hides nothing", () => {
  const { status, stderr, found } = lint("a='Math.sin(x)" + "+ ".repeat(45e5) + "\n");
  expect({ status, stderr }).toEqual({ status: 1, stderr: "" });
  expect(found).toHaveLength(1);
}, 60000);

const breaks = ["\n", "\r", "\r\n", "\u2028", "\u2029"];

test.each(breaks)("comments end at %j and suppress only the intended line", separator => {
  const text = [
    "// note",
    "Math.sin(a);",
    "Math.cos(b); // numcheck-allow: chart",
    "// numcheck-allow: plot",
    "Math.log(c);",
    "Math.exp(d);",
  ].join(separator);
  const { status, stderr, found } = lint(text);
  expect({ status, stderr }).toEqual({ status: 1, stderr: "" });
  expect(found).toEqual([
    { line: 2, printed: "Math.sin(a);" },
    { line: 6, printed: "Math.exp(d);" },
  ]);
});

test.each(breaks)("a string continued across %j hides calls until its closing quote", separator => {
  const last = "Math.sin(x)'; Math.cos(y);";
  const { found } = lint("const s = 'text\\" + separator + last);
  expect(found).toEqual([{ line: 2, printed: last }]);
});
