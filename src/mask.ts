// Hide literal text while retaining template expressions and static member names.
// Preserve offsets so CLI and ESLint locations refer to the original source.
const token = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[`{}]/g;
const regex = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*/y;
const template = /\\[\s\S]|\$\{|`/g;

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

export function mask(source: string, comment: (offset: number) => void) {
  const depths: number[] = [];
  const chars = source.split("");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (!"/`'\"{}".includes(c)) continue;
    token.lastIndex = i;
    let end = i + 1;
    if (c === "/" && !["/", "*"].includes(source[i + 1])) {
      if (!/(?:^|[=(,:!;&|?\[{]|\breturn)\s*$/.test(source.slice(0, i))) continue;
      regex.lastIndex = i;
      if (!regex.test(source)) continue;
      end = regex.lastIndex;
    } else if (c === "`") {
      end = templateEnd(source, end, depths);
    } else if (c === "{" || c === "}") {
      if (!depths.length) continue;
      if (c === "{") depths[depths.length - 1]++;
      else if (depths[depths.length - 1]-- === 0) {
        depths.pop();
        end = templateEnd(source, end, depths);
      } else continue;
    } else {
      const match = token.exec(source);
      if (!match || match.index !== i) continue;
      end = token.lastIndex;
      if (/^\/\/\s*numcheck-allow:\s*\S/.test(match[0])) comment(i);
      if (/^["']\w+["']$/.test(match[0]) && /\[\s*$/.test(source.slice(0, i))) {
        i = end - 1;
        continue;
      }
    }
    for (; i < end; i++) {
      if (chars[i] !== "\n") chars[i] = " ";
    }
    i--;
  }
  return chars.join("");
}
