import { describe, expect, it } from "vitest";
import { normalizeKana, normalizeKenAllKana } from "../src/kana.ts";

describe("normalizeKana", () => {
  it("converts half-width katakana and merges voiced sound marks", () => {
    expect(normalizeKana("ｻｯﾎﾟﾛｼﾁｭｳｵｳｸ")).toBe("サッポロシチュウオウク");
    expect(normalizeKana("ｸｽﾞﾏｷ")).toBe("クズマキ");
  });

  it("converts ASCII letters, digits, symbols and spaces to full-width like mb_convert_kana ASKV", () => {
    expect(normalizeKana("(ｶﾌﾞ) ﾆﾎﾝ")).toBe("（カブ）　ニホン");
    expect(normalizeKana("1-19ﾁｮｳﾒ")).toBe("１－１９チョウメ");
  });

  it("leaves full-width kana untouched", () => {
    expect(normalizeKana("オオドオリニシ（１−１９チョウメ）")).toBe(
      "オオドオリニシ（１−１９チョウメ）",
    );
  });

  it("uses U+2212 for hyphens in KEN_ALL kana, as utf_ken_all.csv does", () => {
    expect(normalizeKenAllKana("ｴｯﾁｭｳﾊﾀ64ﾁﾜﾘ-ｴｯﾁｭｳﾊﾀ66ﾁﾜﾘ")).toBe(
      "エッチュウハタ６４チワリ−エッチュウハタ６６チワリ",
    );
  });
});
