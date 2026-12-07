const HALF_WIDTH_KATAKANA = /[\uff61-\uff9f]+/g;
// Printable ASCII except `"`, `'`, `\` and `~`, as PHP's mb_convert_kana($s, "A") does.
const CONVERTIBLE_ASCII = /[!#-&(-[\]-}]/g;

/**
 * Normalizes kana the way ttskch/jp-postal-code-api does with `mb_convert_kana($s, "ASKV")`:
 * half-width katakana (with voiced marks) to full-width, ASCII letters, digits and symbols to
 * full-width, and spaces to ideographic spaces. Full-width input is returned unchanged.
 * A hyphen becomes U+2212 (MINUS SIGN), which is what utf_ken_all.csv uses in its kana.
 */
export function normalizeKana(value: string): string {
  return value
    .replace(HALF_WIDTH_KATAKANA, (run) => run.normalize("NFKC"))
    .replace(/-/g, "\u2212")
    .replace(CONVERTIBLE_ASCII, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0xfee0))
    .replace(/ /g, "\u3000");
}
