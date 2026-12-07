import { prefectureCode } from "./prefecture.ts";
import {
  appendReading,
  isPlaceholderTown,
  joinSplitRecords,
  removeIdeographicSpaces,
  stripParenthesized,
} from "./town.ts";
import { type AddressUnit, addressUnit } from "./types.ts";

/** One logical KEN_ALL_ROME record (after split rows have been joined). */
export interface RomajiRecord {
  postalCode: string;
  prefectureJa: string;
  cityJa: string;
  townJa: string;
  prefectureEn: string;
  cityEn: string;
  townEn: string;
}

export interface RomajiAddress {
  postalCode: string;
  prefectureCode: string;
  /** Japanese notation, normalized exactly like KEN_ALL so the two files can be matched. */
  ja: AddressUnit;
  en: AddressUnit;
}

function column(row: readonly string[], index: number): string {
  const value = row[index];
  if (value === undefined) {
    throw new Error(`KEN_ALL_ROME row has no column ${index}: ${JSON.stringify(row)}`);
  }
  return value.trim();
}

/** Reads rows of `KEN_ALL_ROME.CSV` (Shift_JIS, long records split across rows). */
export function readRomaji(rows: Iterable<readonly string[]>): RomajiRecord[] {
  const records = (function* () {
    for (const row of rows) {
      yield {
        postalCode: column(row, 0),
        prefectureJa: column(row, 1),
        cityJa: column(row, 2),
        townJa: column(row, 3),
        prefectureEn: column(row, 4),
        cityEn: column(row, 5),
        townEn: column(row, 6),
      } satisfies RomajiRecord;
    }
  })();

  return joinSplitRecords(
    records,
    (r) => `${r.postalCode}\t${r.prefectureJa}\t${r.cityJa}`,
    (r) => r.townJa,
    (head, next) => ({
      ...head,
      townJa: head.townJa + next.townJa,
      townEn: appendReading(head.townEn, next.townEn, "(", ")"),
    }),
  );
}

/** PHP's ucwords(strtolower($s)). */
function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/(^|[ \t\r\n\f\v])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

/** `TOKYO TO` -> `Tokyo`. */
export function formatPrefectureEn(value: string): string {
  return titleCase(value.replace(/ .+$/, ""));
}

/** `CHIYODA KU` -> `Chiyoda-ku`, `SAPPORO SHI CHUUOU KU` -> `Chuuou-ku, Sapporo-shi`. */
export function formatCityEn(value: string): string {
  return titleCase(
    value
      .replace(/^([A-Z]+) ([A-Z]+)$/, "$1-$2")
      .replace(/^([A-Z]+) ([A-Z]+) ([A-Z]+) ([A-Z]+)$/, "$3-$4, $1-$2"),
  );
}

/** `NAGATACHOU (TSUGINOBIRUONOZOKU)` -> `Nagatachou`, `ROPPONGI IZUMIGAADENTAWAA` -> `Izumigaadentawaa, Roppongi`. */
export function formatTownEn(value: string): string {
  return titleCase(
    stripParenthesized(value, "(", ")")
      .trim()
      .replace(/^([A-Z]+) ([A-Z]+)$/, "$2, $1"),
  );
}

export function romajiAddress(record: RomajiRecord): RomajiAddress {
  let townJa = stripParenthesized(removeIdeographicSpaces(record.townJa));
  let townEn = formatTownEn(record.townEn);
  if (isPlaceholderTown(townJa)) {
    townJa = "";
    townEn = "";
  }

  return {
    postalCode: record.postalCode,
    prefectureCode: prefectureCode(record.prefectureJa),
    ja: addressUnit(record.prefectureJa, removeIdeographicSpaces(record.cityJa), townJa),
    en: addressUnit(formatPrefectureEn(record.prefectureEn), formatCityEn(record.cityEn), townEn),
  };
}
