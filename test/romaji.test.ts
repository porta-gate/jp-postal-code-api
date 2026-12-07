import { describe, expect, it } from "vitest";
import {
  formatCityEn,
  formatPrefectureEn,
  formatTownEn,
  readRomaji,
  romajiAddress,
} from "../src/romaji.ts";

describe("English formatting (compatible with ttskch/jp-postal-code-api)", () => {
  it("formats prefectures", () => {
    expect(formatPrefectureEn("TOKYO TO")).toBe("Tokyo");
    expect(formatPrefectureEn("HOKKAIDO")).toBe("Hokkaido");
  });

  it("formats cities, putting the ward before the city", () => {
    expect(formatCityEn("CHIYODA KU")).toBe("Chiyoda-ku");
    expect(formatCityEn("SAPPORO SHI CHUUOU KU")).toBe("Chuuou-ku, Sapporo-shi");
    expect(formatCityEn("OTOKUNI GUN OOYAMAZAKI CHOU")).toBe("Ooyamazaki-chou, Otokuni-gun");
    expect(formatCityEn("MIYAKEJIMA MIYAKE MURA")).toBe("Miyakejima Miyake Mura");
  });

  it("formats towns, dropping parentheses and trailing spaces", () => {
    expect(formatTownEn("NAGATACHOU (TSUGINOBIRUONOZOKU)")).toBe("Nagatachou");
    expect(formatTownEn("ROPPONGI IZUMIGAADENTAWAA")).toBe("Izumigaadentawaa, Roppongi");
    expect(formatTownEn("KYOUWA(88-2.271-10.343-2.404-1.427-3.431-12)")).toBe("Kyouwa");
  });
});

describe("readRomaji", () => {
  it("joins split rows and matches the Japanese notation of KEN_ALL", () => {
    const rows = [
      [
        "0660005",
        "北海道",
        "千歳市",
        "協和（８８−２、２７１−１０、３４",
        "HOKKAIDO",
        "CHITOSE SHI",
        "KYOUWA(88-2.271-10.343-2.404-1.427-",
      ],
      [
        "0660005",
        "北海道",
        "千歳市",
        "３、４３１−１２、４４３−６、６０",
        "HOKKAIDO",
        "CHITOSE SHI",
        "3.431-12.443-6.608-2.641-8.814.842-",
      ],
      [
        "0660005",
        "北海道",
        "千歳市",
        "５、１１３７−３、１３９２、１６５",
        "HOKKAIDO",
        "CHITOSE SHI",
        "5.1137-3.1392.1657.1752-BANCHI)",
      ],
      [
        "1000014",
        "東京都",
        "千代田区",
        "永田町IDEOSPACE（次のビルを除く）",
        "TOKYO TO",
        "CHIYODA KU",
        "NAGATACHOU (TSUGINOBIRUONOZOKU)",
      ],
      [
        "0600000",
        "北海道",
        "札幌市IDEOSPACE中央区",
        "以下に掲載がない場合",
        "HOKKAIDO",
        "SAPPORO SHI CHUUOU KU",
        "IKANIKEISAIGANAIBAAI",
      ],
    ].map((row) => row.map((v) => v.replace("IDEOSPACE", "\u3000")));

    expect(readRomaji(rows).map(romajiAddress)).toEqual([
      {
        postalCode: "0660005",
        prefectureCode: "01",
        ja: {
          prefecture: "北海道",
          address1: "千歳市",
          address2: "協和",
          address3: "",
          address4: "",
        },
        en: {
          prefecture: "Hokkaido",
          address1: "Chitose-shi",
          address2: "Kyouwa",
          address3: "",
          address4: "",
        },
      },
      {
        postalCode: "1000014",
        prefectureCode: "13",
        ja: {
          prefecture: "東京都",
          address1: "千代田区",
          address2: "永田町",
          address3: "",
          address4: "",
        },
        en: {
          prefecture: "Tokyo",
          address1: "Chiyoda-ku",
          address2: "Nagatachou",
          address3: "",
          address4: "",
        },
      },
      {
        postalCode: "0600000",
        prefectureCode: "01",
        ja: {
          prefecture: "北海道",
          address1: "札幌市中央区",
          address2: "",
          address3: "",
          address4: "",
        },
        en: {
          prefecture: "Hokkaido",
          address1: "Chuuou-ku, Sapporo-shi",
          address2: "",
          address3: "",
          address4: "",
        },
      },
    ]);
  });
});
