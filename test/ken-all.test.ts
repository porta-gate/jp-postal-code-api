import { describe, expect, it } from "vitest";
import { kenAllAddress, readKenAll } from "../src/ken-all.ts";

const row = (code: string, kana: [string, string, string], ja: [string, string, string]) => [
  "01101",
  "060  ",
  code,
  ...kana,
  ...ja,
  "0",
  "0",
  "0",
  "0",
  "0",
  "0",
];

const parse = (rows: string[][]) => readKenAll(rows).map(kenAllAddress);

describe("KEN_ALL", () => {
  it("clears 以下に掲載がない場合 and keeps the city", () => {
    const [result] = parse([
      row(
        "0600000",
        ["ﾎｯｶｲﾄﾞｳ", "ｻｯﾎﾟﾛｼﾁｭｳｵｳｸ", "ｲｶﾆｹｲｻｲｶﾞﾅｲﾊﾞｱｲ"],
        ["北海道", "札幌市中央区", "以下に掲載がない場合"],
      ),
    ]);
    expect(result).toEqual({
      postalCode: "0600000",
      address: {
        prefectureCode: "01",
        ja: {
          prefecture: "北海道",
          address1: "札幌市中央区",
          address2: "",
          address3: "",
          address4: "",
        },
        kana: {
          prefecture: "ホッカイドウ",
          address1: "サッポロシチュウオウク",
          address2: "",
          address3: "",
          address4: "",
        },
        en: { prefecture: "", address1: "", address2: "", address3: "", address4: "" },
      },
    });
  });

  it("drops parenthesized parts in both kanji and kana", () => {
    const [result] = parse([
      row(
        "0600042",
        ["ﾎｯｶｲﾄﾞｳ", "ｻｯﾎﾟﾛｼﾁｭｳｵｳｸ", "ｵｵﾄﾞｵﾘﾆｼ(1-19ﾁｮｳﾒ)"],
        ["北海道", "札幌市中央区", "大通西（１〜１９丁目）"],
      ),
    ]);
    expect(result?.address.ja.address2).toBe("大通西");
    expect(result?.address.kana.address2).toBe("オオドオリニシ");
  });

  it("joins a record split across rows (legacy KEN_ALL.CSV)", () => {
    const result = parse([
      row(
        "0660005",
        ["ﾎｯｶｲﾄﾞｳ", "ﾁﾄｾｼ", "ｷｮｳﾜ(88-2､271-10､343-2､404-1､427-"],
        ["北海道", "千歳市", "協和（８８−２、２７１−１０、３４３−２、４０４−１、４２７−"],
      ),
      row(
        "0660005",
        ["ﾎｯｶｲﾄﾞｳ", "ﾁﾄｾｼ", "3､431-12､443-6､608-2､641-8､814､842-"],
        ["北海道", "千歳市", "３、４３１−１２、４４３−６、６０８−２、６４１−８、８１４、８４２−"],
      ),
      row(
        "0660005",
        ["ﾎｯｶｲﾄﾞｳ", "ﾁﾄｾｼ", "5､1137-3､1392､1657､1752ﾊﾞﾝﾁ)"],
        ["北海道", "千歳市", "５、１１３７−３、１３９２、１６５７、１７５２番地）"],
      ),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]?.address.ja.address2).toBe("協和");
    expect(result[0]?.address.kana.address2).toBe("キョウワ");
  });

  it.each([
    ["利島村一円", "ﾄｼﾏﾑﾗｲﾁｴﾝ"],
    ["境町の次に番地がくる場合", "ｻｶｲﾏﾁﾉﾂｷﾞﾆﾊﾞﾝﾁｶﾞｸﾙﾊﾞｱｲ"],
    ["穴明２２地割、穴明２３地割", "ｱﾅｱｹ22ﾁﾜﾘ､ｱﾅｱｹ23ﾁﾜﾘ"],
  ])("clears the placeholder town %s", (town, kana) => {
    const [result] = parse([row("1000301", ["ﾄｳｷｮｳﾄ", "ﾄｼﾏﾑﾗ", kana], ["東京都", "利島村", town])]);
    expect(result?.address.ja.address2).toBe("");
    expect(result?.address.kana.address2).toBe("");
  });

  it("rejects an unknown prefecture", () => {
    expect(() => parse([row("0000000", ["X", "X", "X"], ["架空県", "架空市", ""])])).toThrow(
      /Unknown prefecture/,
    );
  });
});
