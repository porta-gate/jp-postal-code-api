import { describe, expect, it } from "vitest";
import {
  hasOpenParenthesis,
  isPlaceholderTown,
  joinSplitRecords,
  stripParenthesized,
} from "../src/town.ts";

describe("stripParenthesized", () => {
  it("drops the parenthesized supplement", () => {
    expect(stripParenthesized("大通西（１〜１９丁目）")).toBe("大通西");
    expect(stripParenthesized("永田町（次のビルを除く）")).toBe("永田町");
  });

  it("handles fragments of a split record", () => {
    expect(stripParenthesized("協和（８８−２、２７１−１０")).toBe("協和");
    expect(stripParenthesized("１７５２番地）")).toBe("");
  });

  it("supports ASCII parentheses for romaji", () => {
    expect(stripParenthesized("NAGATACHOU (TSUGINOBIRUONOZOKU)", "(", ")")).toBe("NAGATACHOU ");
  });
});

describe("isPlaceholderTown", () => {
  it.each([
    "以下に掲載がない場合",
    "利島村一円",
    "境町の次に番地がくる場合",
    "穴明２２地割、穴明２３地割",
  ])("treats %s as no town", (town) => {
    expect(isPlaceholderTown(town)).toBe(true);
  });

  it.each(["一円", "永田町", "大通西", ""])("keeps %s", (town) => {
    expect(isPlaceholderTown(town)).toBe(false);
  });
});

describe("joinSplitRecords", () => {
  type Row = { code: string; town: string };
  const join = (rows: Row[]) =>
    joinSplitRecords(
      rows,
      (r) => r.code,
      (r) => r.town,
      (a, b) => ({ code: a.code, town: a.town + b.town }),
    );

  it("joins rows until the parenthesis closes", () => {
    expect(
      join([
        { code: "0660005", town: "協和（８８−２、" },
        { code: "0660005", town: "３、４３１−１２、" },
        { code: "0660005", town: "１７５２番地）" },
        { code: "0660005", town: "別の町域" },
      ]),
    ).toEqual([
      { code: "0660005", town: "協和（８８−２、３、４３１−１２、１７５２番地）" },
      { code: "0660005", town: "別の町域" },
    ]);
  });

  it("never joins rows of different postal codes", () => {
    expect(
      join([
        { code: "0285102", town: "葛巻（第４０地割「５７番地１２５、" },
        { code: "0285103", town: "江刈" },
      ]),
    ).toHaveLength(2);
  });

  it("detects unbalanced parentheses", () => {
    expect(hasOpenParenthesis("協和（８８")).toBe(true);
    expect(hasOpenParenthesis("協和（８８）")).toBe(false);
  });
});
