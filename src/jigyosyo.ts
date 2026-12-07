import { normalizeKana } from "./kana.ts";
import type { PostalAddress } from "./ken-all.ts";
import { prefectureCode } from "./prefecture.ts";
import { addressUnit } from "./types.ts";

// Column positions in JIGYOSYO.CSV.
const COL = {
  nameKana: 1,
  name: 2,
  prefecture: 3,
  city: 4,
  town: 5,
  street: 6,
  postalCode: 7,
} as const;

function column(row: readonly string[], index: number): string {
  const value = row[index];
  if (value === undefined) {
    throw new Error(`JIGYOSYO row has no column ${index}: ${JSON.stringify(row)}`);
  }
  return value.trim();
}

/**
 * Converts a row of `JIGYOSYO.CSV` (大口事業所個別番号). The data only has kana for the business
 * name and no romaji, so the other kana fields and all English fields stay empty.
 */
export function jigyosyoAddress(row: readonly string[]): PostalAddress {
  const prefecture = column(row, COL.prefecture);
  return {
    postalCode: column(row, COL.postalCode),
    address: {
      prefectureCode: prefectureCode(prefecture),
      ja: addressUnit(
        prefecture,
        column(row, COL.city),
        column(row, COL.town),
        column(row, COL.street),
        column(row, COL.name).replace(/\u3000/g, " "),
      ),
      kana: addressUnit("", "", "", "", normalizeKana(column(row, COL.nameKana))),
      en: addressUnit(),
    },
  };
}
