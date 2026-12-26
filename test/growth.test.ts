// Lint time must grow with the length of the source, whatever the source holds.
// Each case compares one long text with many short texts of the same total length.
// Linear work gives a ratio near 1. Work that grows with the square gives about 16.
import { expect, test } from "vitest";
import { mask } from "../src/mask.ts";
import { scan } from "../src/scan.ts";

const times = 16;
const rounds = 5;
const limit = 4;

const lines = (line: string) => (length: number) => (line + "\n").repeat(length);
const comment = lines(" words in a comment");

const cases: [string, number, (length: number) => string][] = [
  ["divisions", 500, lines("const a = b / c;")],
  ["findings", 500, lines("const a = Math.sin(x) + x ** y;")],
  ["allowed lines", 500, lines("Math.sin(x) // numcheck-allow: rendering")],
  ["quoted words", 500, lines("a['word'] = 'word';")],
  ["quotes without an end", 500, lines("it's")],
  ["escaped quotes in a string without an end", 150, length => "a = \"" + "\\\"a".repeat(length) + "\n"],
  ["comments without an end", 200, lines("/* a")],
  ["a comment after a property", 100, length => "Math.PI\n/*" + comment(length) + "*/"],
  ["a comment after the object", 100, length => "Math\n/*" + comment(length) + "*/"],
  ["brackets in regular expressions", 500, length => "x = " + "=/[/".repeat(length) + "]\n"],
];

/** The shortest of a few runs is the one that the machine disturbed least. Slow work runs once. */
function time(sources: string[]) {
  let best = Infinity;
  for (let round = 0; round < rounds && (best < 500 || !round); round++) {
    const start = performance.now();
    for (const source of sources) scan(source, []);
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

test.each(cases)("%s", (_, length, text) => {
  const short = Array.from({ length: times }, () => text(length));
  const long = [text(length * times)];
  time(short);
  time(long);
  expect(time(long) / time(short)).toBeLessThan(limit);
}, 60000);

test("classes in a regular expression without an end", () => {
  // Trying each class both ways doubles the work per class: 2 to the power of 22 steps here.
  const text = (classes: number, length: number) => lines("x = /" + "[a]".repeat(classes))(length);
  const [few, many] = [text(1, 2200), text(22, 100)];
  time([few]);
  expect(time([many]) / time([few])).toBeLessThan(limit);
}, 60000);

test("a bracket opens a class only if the expression can end after it", () => {
  const hidden = (source: string) => mask(source, () => {}).replaceAll(" ", "_");
  expect(hidden("a=/[/]/g;b")).toBe("a=______;b");
  expect(hidden("a=/[/]\n/b")).toBe("a=___]\n/b");
  expect(hidden("a=/\\[/]/")).toBe("a=____]/");
  expect(hidden("a=/[b\\/c]")).toBe("a=/[b\\/c]");
});
