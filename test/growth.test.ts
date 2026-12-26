// Lint time must grow with the length of the source, whatever the source holds.
// Each case compares one long text with many short texts of the same total length.
// Linear work gives a ratio near 1. Work that grows with the square gives about 16.
import { expect, test } from "vitest";
import { excerpts } from "../src/excerpt.ts";
import { mask } from "../src/mask.ts";
import { scan } from "../src/scan.ts";

const times = 16;
const rounds = 40;
const limit = 4;

const lines = (line: string) => (length: number) => (line + "\n").repeat(length);
const comment = lines(" words in a comment");

const cases: [string, number, (length: number) => string][] = [
  ["divisions", 500, lines("const a = b / c;")],
  ["findings", 500, lines("const a = Math.sin(x) + x ** y;")],
  ["findings on one line", 500, length => "const a = Math.sin(x) + x ** y;".repeat(length)],
  ["allowed lines", 500, lines("Math.sin(x) // numcheck-allow: rendering")],
  ["quoted words", 500, lines("a['word'] = 'word';")],
  ["quotes without an end", 500, lines("it's")],
  ["escaped quotes in a string without an end", 150, length => "a = \"" + "\\\"a".repeat(length) + "\n"],
  ["comments without an end", 200, lines("/* a")],
  ["a comment after a property", 100, length => "Math.PI\n/*" + comment(length) + "*/"],
  ["a comment after the object", 100, length => "Math\n/*" + comment(length) + "*/"],
  ["brackets in regular expressions", 500, length => "x = " + "=/[/".repeat(length) + "]\n"],
];

/** Find and show, as the command does. */
function lint(source: string) {
  const excerpt = excerpts(source);
  for (const { offset } of scan(source, [])) excerpt(offset);
}

/**
 * Time of the long text over the time of the short ones. Both run in turn, so a busy machine slows both.
 * The shortest of many runs is the one that it disturbed least. Slow work runs less often.
 */
function ratio(long: string[], short: string[]) {
  const best = [Infinity, Infinity];
  const began = performance.now();
  for (let round = 0; round < rounds && performance.now() - began < 1000; round++) {
    for (const [index, sources] of [long, short].entries()) {
      const start = performance.now();
      for (const source of sources) lint(source);
      best[index] = Math.min(best[index], performance.now() - start);
    }
  }
  return best[0] / best[1];
}

test.each(cases)("%s", (_, length, text) => {
  const short = Array.from({ length: times }, () => text(length));
  expect(ratio([text(length * times)], short)).toBeLessThan(limit);
}, 60000);

test("classes in a regular expression without an end", () => {
  // Trying each class both ways doubles the work per class: 2 to the power of 22 steps here.
  const text = (classes: number, length: number) => lines("x = /" + "[a]".repeat(classes))(length);
  expect(ratio([text(22, 100)], [text(1, 2200)])).toBeLessThan(limit);
}, 60000);

test("a bracket opens a class only if the expression can end after it", () => {
  const hidden = (source: string) => mask(source, () => {}).replaceAll(" ", "_");
  expect(hidden("a=/[/]/g;b")).toBe("a=______;b");
  expect(hidden("a=/[/]\n/b")).toBe("a=___]\n/b");
  expect(hidden("a=/\\[/]/")).toBe("a=____]/");
  expect(hidden("a=/[b\\/c]")).toBe("a=/[b\\/c]");
});
