// Show the source around a finding in a length that does not depend on the length of its line.
// Read the ends of each line once, so many findings on one line take linear time.
const width = 120;

/** The ends of the line at an offset, without its outer blanks, and the offset of its line break. */
function lineAround(source: string, offset: number) {
  const first = source.lastIndexOf("\n", offset) + 1;
  const newline = source.indexOf("\n", offset);
  const next = newline < 0 ? source.length : newline;
  const line = source.slice(first, next);
  return { start: next - line.trimStart().length, end: first + line.trimEnd().length, next };
}

/** Whether an offset lies between the two code units of one character. */
function splits(source: string, offset: number) {
  return (source.charCodeAt(offset) & 0xfc00) === 0xdc00;
}

/**
 * Return a function that gives the line at an offset. Of a line above `width` characters it gives that many around
 * the offset, with an ellipsis for each part left out. Offsets come in ascending order.
 */
export function excerpts(source: string) {
  // For slicing only, either half of CRLF is a boundary. Preserve all UTF-16 offsets.
  const boundaries = source.replace(/[\r\u2028\u2029]/g, "\n");
  let line = { start: 0, end: 0, next: 0 };
  return (offset: number) => {
    if (offset >= line.next) line = lineAround(boundaries, offset);
    const { start, end } = line;
    const from = Math.max(start, Math.min(offset - width / 2, end - width));
    const to = Math.min(from + width, end);
    const text = source.slice(from + Number(splits(source, from)), to - Number(splits(source, to)));
    return (from > start ? "…" : "") + text + (to < end ? "…" : "");
  };
}
