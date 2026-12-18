// Native digest prefixes from docs/measurements.md#numcheck-survey-results.
// Each pair cites the darwin arm64 and linux x64 runs, in that order.
const prefixes = {
  sin: ["b5dfee40a04c", "b0405cbce3f1"],
  cos: ["6cda2434efbb", "37b21a2af94e"],
  tan: ["ea589d32f476", "14cb65889d6b"],
  atan: ["ca9c5fa45b96", "045b3a32641e"],
  asin: ["eb701ddb5c07", "05829ff9764a"],
  acos: ["36317aba9439", "f13b93f9e702"],
  exp: ["4b22f1e29f07", "d0cc149f8ca7"],
  log: ["4f776a3535f4", "6e92929ffaf0"],
  pow: ["288ba6f3057f", "c55cd9a209b9"],
  atan2: ["ed890d4d086e", "5b91637efcc8"],
  sinh: ["ac1ccb8a2d56", "f79428961a94"],
  expm1: ["a7f09bf88e34", "f7f5bd227621"],
  log1p: ["8f95af012616", "6d3c49f6fdd5"],
  cbrt: ["ceaf84f14a33", "ceaf84f14a33"],
  cosh: ["e5c40313ac60", "ab42a56c2c0c"],
  tanh: ["f52aa3996ea1", "f52aa3996ea1"],
  asinh: ["f842f8c87a90", "53ddaf7ba37c"],
  acosh: ["48231b5d7e9c", "d9ca31d0ac62"],
  atanh: ["b0993f03f9ce", "a99296910e2d"],
  log2: ["bcda1f0079e0", "bcda1f0079e0"],
  log10: ["b6d4082aa423", "521e1fc52bc2"],
  hypot: ["69f758a68115", "69f758a68115"],
} as const;

export const names = Object.keys(prefixes);
const differences = new Set(Object.entries(prefixes)
  .filter(([, [left, right]]) => left !== right)
  .map(([name]) => name));

export function flagged(name: string, strict: boolean) {
  return strict ? names.includes(name) : differences.has(name);
}

export const pkg = (name: string) => "@stdlib/math-base-special-" + (name === "log" ? "ln" : name);
