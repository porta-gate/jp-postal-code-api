/**
 * Rules for the 町域 (town) column shared by KEN_ALL and KEN_ALL_ROME.
 * They mirror ttskch/jp-postal-code-api so that the output stays compatible.
 */

const NOT_LISTED = new Set(["以下に掲載がない場合", "以下に記載がない場合"]);

/** True while a (possibly partial) 町域 still has an unclosed parenthesis. */
export function hasOpenParenthesis(town: string, open = "（", close = "）"): boolean {
  let depth = 0;
  for (const ch of town) {
    if (ch === open) depth++;
    else if (ch === close) depth--;
  }
  return depth > 0;
}

/**
 * Appends the reading (kana or romaji) of a continuation row. When the reading itself was not
 * split, Japan Post repeats the whole reading on every continuation row; those copies are dropped.
 */
export function appendReading(head: string, next: string, open: string, close: string): string {
  return hasOpenParenthesis(head, open, close) ? head + next : head;
}

/** Drops the parenthesized supplement, e.g. `大通西（１〜１９丁目）` -> `大通西`. */
export function stripParenthesized(value: string, open = "（", close = "）"): string {
  const start = value.indexOf(open);
  let result = start === -1 ? value : value.slice(0, start);
  const end = result.lastIndexOf(close);
  if (end !== -1) result = result.slice(end + close.length);
  return result;
}

/**
 * True when the (already parenthesis-stripped) 町域 is not a real town name and the address
 * should end at the city: `以下に掲載がない場合`, `○○一円`, `○○の次に番地がくる場合`, and
 * lists of several towns joined with `、`.
 */
export function isPlaceholderTown(town: string): boolean {
  return (
    NOT_LISTED.has(town) ||
    /.一円$/u.test(town) ||
    town.endsWith("の次に番地がくる場合") ||
    town.includes("、")
  );
}

export function removeIdeographicSpaces(value: string): string {
  return value.replace(/\u3000/g, "");
}

/** Joins KEN_ALL / KEN_ALL_ROME records that Japan Post split across several CSV rows. */
export function joinSplitRecords<T>(
  rows: Iterable<T>,
  key: (row: T) => string,
  town: (row: T) => string,
  merge: (head: T, continuation: T) => T,
): T[] {
  const result: T[] = [];
  let pending: T | undefined;
  for (const row of rows) {
    if (pending !== undefined && hasOpenParenthesis(town(pending)) && key(pending) === key(row)) {
      pending = merge(pending, row);
      continue;
    }
    if (pending !== undefined) result.push(pending);
    pending = row;
  }
  if (pending !== undefined) result.push(pending);
  return result;
}
