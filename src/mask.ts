// Hide literal text while retaining template expressions and static member names.
// Preserve offsets so CLI and ESLint locations refer to the original source.
// Look back over blanks only and never search a range without an end twice, so time is linear.
const template = /\\[\s\S]|\$\{|`/g;
const flags = /[a-z]*/y;
const lineFeed = 10;
const backslash = 92;

/** Whether a character ends a line. A backslash does not escape such a character. */
function endsLine(code: number) {
  return code === lineFeed || code === 13 || code === 0x2028 || code === 0x2029;
}

function templateEnd(source: string, start: number, depths: number[]) {
  template.lastIndex = start;
  for (let match; (match = template.exec(source));) {
    if (match[0] === "`") return template.lastIndex;
    if (match[0] === "${") {
      depths.push(0);
      return template.lastIndex;
    }
  }
  return source.length;
}

function lineEnd(source: string, offset: number) {
  const newline = source.indexOf("\n", offset);
  return newline < 0 ? source.length : newline;
}

/** Offset of the last character before `offset` that is not blank, or -1. */
function previous(source: string, offset: number) {
  do offset--; while (offset >= 0 && /\s/.test(source[offset]));
  return offset;
}

/** A slash starts a regular expression at the start of the text, after an operator and after return. */
function expectsRegex(source: string, slash: number) {
  const last = previous(source, slash);
  return last < 0 || /(?:[=(,:!;&|?\[{]|\breturn)$/.test(source.slice(Math.max(0, last - 6), last + 1));
}

/**
 * Ends of the regular expression bodies that start at each offset of a line, or 0 without an end.
 * A bracket opens a class if an end follows the class. Otherwise it stands for itself.
 */
function bodies(source: string, from: number) {
  const to = lineEnd(source, from);
  const classes = new Int32Array(to - from + 1);
  const ends = new Int32Array(to - from + 1);
  for (let i = to - from - 1; i >= 0; i--) {
    const c = source[from + i];
    const escaped = c === "\\";
    if (escaped && (i + 1 === to - from || /[\r\u2028\u2029]/.test(source[from + i + 1]))) continue;
    const next = escaped ? i + 2 : i + 1;
    classes[i] = c === "]" ? next : classes[next];
    if (c === "/") ends[i] = from + next;
    else ends[i] = (c === "[" && classes[next] && ends[classes[next]]) || ends[next];
  }
  return { from, to, ends };
}

/** Return a function that gives the end of the literal or comment at an offset, or 0 without an end. */
function literals(source: string) {
  const open: Record<string, number> = { '"': 0, "'": 0, "/": 0 };
  let line = { from: 0, to: 0, ends: new Int32Array(0) };
  // A repeated choice in a regular expression would keep a place to return to for each character.
  const stringEnd = (start: number) => {
    const quote = source.charCodeAt(start);
    let i = start + 1;
    for (; i < source.length; i++) {
      const code = source.charCodeAt(i);
      if (code === quote) return i + 1;
      if (code === lineFeed || (code === backslash && endsLine(source.charCodeAt(i + 1)))) break;
      if (code === backslash) i++;
    }
    open[source[start]] = i;
    return 0;
  };
  const commentEnd = (i: number) => {
    const end = source.indexOf("*/", i + 2);
    if (end < 0) open["/"] = source.length;
    return end < 0 ? 0 : end + 2;
  };
  const regexEnd = (i: number) => {
    if (!expectsRegex(source, i)) return 0;
    if (i >= line.to) line = bodies(source, i + 1);
    flags.lastIndex = line.ends[i + 1 - line.from];
    return flags.lastIndex && flags.test(source) ? flags.lastIndex : 0;
  };
  return (i: number) => {
    const next = source[i + 1];
    if (source[i] !== "/") return i < open[source[i]] ? 0 : stringEnd(i);
    if (next === "/") return lineEnd(source, i);
    if (next === "*") return i < open["/"] ? 0 : commentEnd(i);
    return regexEnd(i);
  };
}

export function mask(source: string, comment: (offset: number) => void) {
  const depths: number[] = [];
  let masked = "";
  let copied = 0;
  const literalEnd = literals(source);
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (!"/`'\"{}".includes(c)) continue;
    let end = i + 1;
    if (c === "`") {
      end = templateEnd(source, end, depths);
    } else if (c === "{" || c === "}") {
      if (!depths.length) continue;
      if (c === "{") depths[depths.length - 1]++;
      else if (depths[depths.length - 1]-- === 0) {
        depths.pop();
        end = templateEnd(source, end, depths);
      } else continue;
    } else {
      end = literalEnd(i);
      if (!end) continue;
      const text = source.slice(i, end);
      if (/^\/\/\s*numcheck-allow:\s*\S/.test(text)) comment(i);
      if (/^["']\w+["']$/.test(text) && source[previous(source, i)] === "[") {
        i = end - 1;
        continue;
      }
    }
    masked += source.slice(copied, i) + source.slice(i, end).replace(/[^\n]+/g, run => " ".repeat(run.length));
    copied = end;
    i = end - 1;
  }
  return masked + source.slice(copied);
}
