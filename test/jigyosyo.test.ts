import { describe, expect, it } from "vitest";
import { jigyosyoAddress } from "../src/jigyosyo.ts";

describe("JIGYOSYO", () => {
  it("puts the business name in address4 and only its kana in kana", () => {
    const row = [
      "01101",
      "(ｶﾌﾞ) ﾆﾎﾝｹｲｻﾞｲｼﾝﾌﾞﾝｼﾔ ｻﾂﾎﾟﾛｼｼﾔ",
      "株式会社IDEOSPACE日本経済新聞社IDEOSPACE札幌支社",
      "北海道",
      "札幌市中央区",
      "北一条西",
      "６丁目１−２アーバンネット札幌ビル２Ｆ",
      "0608621",
      "060  ",
      "札幌中央",
      "0",
      "0",
      "0",
    ].map((v) => v.replaceAll("IDEOSPACE", "\u3000"));

    expect(jigyosyoAddress(row)).toEqual({
      postalCode: "0608621",
      address: {
        prefectureCode: "01",
        ja: {
          prefecture: "北海道",
          address1: "札幌市中央区",
          address2: "北一条西",
          address3: "６丁目１−２アーバンネット札幌ビル２Ｆ",
          address4: "株式会社 日本経済新聞社 札幌支社",
        },
        kana: {
          prefecture: "",
          address1: "",
          address2: "",
          address3: "",
          address4: "（カブ）IDEOSPACEニホンケイザイシンブンシヤIDEOSPACEサツポロシシヤ".replaceAll(
            "IDEOSPACE",
            "\u3000",
          ),
        },
        en: { prefecture: "", address1: "", address2: "", address3: "", address4: "" },
      },
    });
  });
});
