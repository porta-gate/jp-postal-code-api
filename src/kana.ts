const HALF_WIDTH_KATAKANA = /[\uff61-\uff9f]+/g;
// Printable ASCII except `"`, `'`, `\` and `~`, as PHP's mb_convert_kana($s, "A") does.
const CONVERTIBLE_ASCII = /[!#-&(-[\]-}]/g;

/**
 * Normalizes kana the way ttskch/jp-postal-code-api does with `mb_convert_kana($s, "ASKV")`:
 * half-width katakana (with voiced marks) to full-width, ASCII letters, digits and symbols to
 * full-width, and spaces to ideographic spaces. Full-width input is returned unchanged.
 */
export function normalizeKana(value: string): string {
  return value
    .replace(HALF_WIDTH_KATAKANA, (run) => run.normalize("NFKC"))
    .replace(CONVERTIBLE_ASCII, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0xfee0))
    .replace(/ /g, "\u3000");
}

/**
 * Kana of KEN_ALL. The legacy Shift_JIS file has half-width `-`, which {@link normalizeKana} turns
 * into U+FF0D; utf_ken_all.csv has U+2212 (MINUS SIGN). Both files give the same output this way.
 */
export function normalizeKenAllKana(value: string): string {
  return normalizeKana(value).replace(/\uff0d/g, "\u2212");
}
