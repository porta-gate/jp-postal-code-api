const QUOTE = 0x22;
const COMMA = 0x2c;
const CR = 0x0d;
const LF = 0x0a;

/**
 * Parses RFC 4180 style CSV (quoted fields, `""` escapes, CRLF or LF line breaks).
 * Blank lines are skipped. A leading UTF-8 BOM is ignored.
 */
export function* parseCsv(text: string): Generator<string[]> {
  const n = text.length;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  let row: string[] = [];

  while (i < n) {
    if (text.charCodeAt(i) === QUOTE) {
      i++;
      let value = "";
      let start = i;
      for (;;) {
        const q = text.indexOf('"', i);
        if (q === -1) {
          throw new Error(`Unterminated quoted field starting at offset ${start - 1}`);
        }
        if (text.charCodeAt(q + 1) === QUOTE) {
          value += text.slice(start, q + 1);
          i = q + 2;
          start = i;
          continue;
        }
        value += text.slice(start, q);
        i = q + 1;
        break;
      }
      row.push(value);
    } else {
      let j = i;
      while (j < n) {
        const c = text.charCodeAt(j);
        if (c === COMMA || c === CR || c === LF) break;
        j++;
      }
      row.push(text.slice(i, j));
      i = j;
    }

    if (i >= n) break;
    const c = text.charCodeAt(i);
    if (c === COMMA) {
      i++;
      if (i >= n) row.push("");
      continue;
    }
    if (c === CR || c === LF) {
      if (!(row.length === 1 && row[0] === "")) yield row;
      row = [];
      i += c === CR && text.charCodeAt(i + 1) === LF ? 2 : 1;
      continue;
    }
    throw new Error(`Unexpected character after a quoted field at offset ${i}`);
  }

  if (row.length > 0 && !(row.length === 1 && row[0] === "")) yield row;
}
