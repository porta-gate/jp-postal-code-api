import { normalizeKenAllKana } from "./kana.ts";
import { prefectureCode } from "./prefecture.ts";
import {
  appendReading,
  isPlaceholderTown,
  joinSplitRecords,
  removeIdeographicSpaces,
  stripParenthesized,
} from "./town.ts";
import { type Address, addressUnit } from "./types.ts";

/** One logical KEN_ALL record (after split rows have been joined). */
export interface KenAllRecord {
  postalCode: string;
  prefectureJa: string;
  cityJa: string;
  townJa: string;
  prefectureKana: string;
  cityKana: string;
  townKana: string;
}

export interface PostalAddress {
  postalCode: string;
  address: Address;
}

// Column positions shared by utf_ken_all.csv and the legacy KEN_ALL.CSV.
const COL = {
  postalCode: 2,
  prefectureKana: 3,
  cityKana: 4,
  townKana: 5,
  prefectureJa: 6,
  cityJa: 7,
  townJa: 8,
} as const;

function column(row: readonly string[], index: number): string {
  const value = row[index];
  if (value === undefined) {
    throw new Error(`KEN_ALL row has no column ${index}: ${JSON.stringify(row)}`);
  }
  return value.trim();
}

/**
 * Reads rows of `utf_ken_all.csv` (UTF-8, one record per row, full-width kana) or the legacy
 * `KEN_ALL.CSV` (Shift_JIS, half-width kana, long records split across rows).
 */
export function readKenAll(rows: Iterable<readonly string[]>): KenAllRecord[] {
  const records = (function* () {
    for (const row of rows) {
      yield {
        postalCode: column(row, COL.postalCode),
        prefectureJa: column(row, COL.prefectureJa),
        cityJa: column(row, COL.cityJa),
        townJa: column(row, COL.townJa),
        prefectureKana: normalizeKenAllKana(column(row, COL.prefectureKana)),
        cityKana: normalizeKenAllKana(column(row, COL.cityKana)),
        townKana: normalizeKenAllKana(column(row, COL.townKana)),
      } satisfies KenAllRecord;
    }
  })();

  return joinSplitRecords(
    records,
    (r) => `${r.postalCode}\t${r.prefectureJa}\t${r.cityJa}`,
    (r) => r.townJa,
    (head, next) => ({
      ...head,
      townJa: head.townJa + next.townJa,
      townKana: appendReading(head.townKana, next.townKana, "（", "）"),
    }),
  );
}

export function kenAllAddress(record: KenAllRecord): PostalAddress {
  let townJa = stripParenthesized(removeIdeographicSpaces(record.townJa));
  let townKana = stripParenthesized(record.townKana);
  if (isPlaceholderTown(townJa)) {
    townJa = "";
    townKana = "";
  }

  return {
    postalCode: record.postalCode,
    address: {
      prefectureCode: prefectureCode(record.prefectureJa),
      ja: addressUnit(record.prefectureJa, removeIdeographicSpaces(record.cityJa), townJa),
      kana: addressUnit(record.prefectureKana, record.cityKana, townKana),
      en: addressUnit(),
    },
  };
}
