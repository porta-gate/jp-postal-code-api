import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { build } from "../src/build.ts";
import { decode, extractCsv } from "../src/sources.ts";
import type { ApiResource } from "../src/types.ts";

// Excerpts of Japan Post's data in the original encodings (UTF-8 / Shift_JIS, CRLF).
const fixture = (name: string) => join(import.meta.dirname, "fixtures", name);
const NOW = () => new Date("2026-01-01T00:00:00Z");

let work: string;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "jp-postal-code-api-"));
});
afterEach(() => {
  rmSync(work, { recursive: true, force: true });
});

function zipFixture(name: string): string {
  const path = join(work, `${name}.zip`);
  writeFileSync(path, zipSync({ [name]: readFileSync(fixture(name)) }));
  return path;
}

async function buildFixtures(outDir: string, legacyKenAll = false) {
  return build({
    outDir,
    legacyKenAll,
    localFiles: {
      kenAll: zipFixture(legacyKenAll ? "KEN_ALL.CSV" : "utf_ken_all.csv"),
      romaji: zipFixture("KEN_ALL_ROME.CSV"),
      jigyosyo: fixture("JIGYOSYO.CSV"),
    },
    minPostalCodes: 1,
    now: NOW,
  });
}

function readAll(dir: string): Map<string, string> {
  return new Map(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), "utf8")]));
}

const readResource = (dir: string, code: string): ApiResource =>
  JSON.parse(readFileSync(join(dir, `${code}.json`), "utf8"));

describe("build", () => {
  it("writes the ttskch-compatible JSON for 1000014", async () => {
    const result = await buildFixtures(join(work, "dist"));
    expect(result.postalCodes).toBe(14);
    expect(readFileSync(join(result.outputDir, "1000014.json"), "utf8")).toBe(
      JSON.stringify({
        postalCode: "1000014",
        addresses: [
          {
            prefectureCode: "13",
            ja: {
              prefecture: "東京都",
              address1: "千代田区",
              address2: "永田町",
              address3: "",
              address4: "",
            },
            kana: {
              prefecture: "トウキョウト",
              address1: "チヨダク",
              address2: "ナガタチョウ",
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
        ],
      }),
    );
  });

  it("produces the same output from utf_ken_all.csv and the split legacy KEN_ALL.CSV", async () => {
    const utf = await buildFixtures(join(work, "utf"));
    const legacy = await buildFixtures(join(work, "legacy"), true);
    const utfFiles = readAll(utf.outputDir);
    const legacyFiles = readAll(legacy.outputDir);
    utfFiles.delete("meta.json");
    legacyFiles.delete("meta.json");
    expect(legacyFiles).toEqual(utfFiles);
  });

  it("joins the split romaji record of 0660005", async () => {
    const { outputDir } = await buildFixtures(join(work, "dist"));
    const [address] = readResource(outputDir, "0660005").addresses;
    expect(address?.ja.address2).toBe("協和");
    expect(address?.kana.address2).toBe("キョウワ");
    expect(address?.en).toEqual({
      prefecture: "Hokkaido",
      address1: "Chitose-shi",
      address2: "Kyouwa",
      address3: "",
      address4: "",
    });
  });

  it("lists every prefecture of a postal code shared across a border (6180000)", async () => {
    const { outputDir } = await buildFixtures(join(work, "dist"));
    const resource = readResource(outputDir, "6180000");
    expect(resource.addresses.map((a) => [a.prefectureCode, a.ja.address1, a.en.address1])).toEqual(
      [
        ["26", "乙訓郡大山崎町", "Ooyamazaki-chou, Otokuni-gun"],
        ["27", "三島郡島本町", "Shimamoto-chou, Mishima-gun"],
      ],
    );
  });

  it("keeps towns over cleared lists and matches romaji across ～ and 〜 (0295523)", async () => {
    const { outputDir } = await buildFixtures(join(work, "dist"));
    const resource = readResource(outputDir, "0295523");
    expect(resource.addresses.map((a) => [a.ja.address2, a.en.address2])).toEqual([
      ["越中畑６４地割〜越中畑６６地割", "Ecchuuhata64-chiwari-ecchuuhata66-c"],
      ["白木野６７地割", "Shirokino67-chiwari"],
      ["芦ケ沢７２地割", "Yoshigasawa72-chiwari"],
    ]);
  });

  it("ignores readings repeated on continuation rows (6008023)", async () => {
    const { outputDir } = await buildFixtures(join(work, "dist"));
    const [address] = readResource(outputDir, "6008023").addresses;
    expect(address?.ja.address2).toBe("富永町");
    expect(address?.kana.address2).toBe("トミナガチョウ");
    expect(address?.en.address2).toBe("Tominagachou");
  });

  it("clears placeholder towns (一円, の次に番地がくる場合)", async () => {
    const { outputDir } = await buildFixtures(join(work, "dist"));
    for (const code of ["1000301", "3060433"]) {
      const [address] = readResource(outputDir, code).addresses;
      expect(address?.ja.address2).toBe("");
      expect(address?.kana.address2).toBe("");
      expect(address?.en.address2).toBe("");
      expect(address?.en.prefecture).not.toBe("");
    }
  });

  it("includes 事業所 codes without English notation (1008111)", async () => {
    const { outputDir } = await buildFixtures(join(work, "dist"));
    expect(readResource(outputDir, "1008111").addresses).toEqual([
      {
        prefectureCode: "13",
        ja: {
          prefecture: "東京都",
          address1: "千代田区",
          address2: "千代田",
          address3: "１−１",
          address4: "宮内庁",
        },
        kana: {
          prefecture: "",
          address1: "",
          address2: "",
          address3: "",
          address4: "クナイチヨウ",
        },
        en: { prefecture: "", address1: "", address2: "", address3: "", address4: "" },
      },
    ]);
  });

  it("rewrites only changed files and removes postal codes that disappeared", async () => {
    const outDir = join(work, "dist");
    const first = await buildFixtures(outDir);
    expect(first.written).toBe(15);
    writeFileSync(join(first.outputDir, "9999999.json"), "{}");

    const second = await buildFixtures(outDir);
    expect(second).toMatchObject({ written: 0, unchanged: 15, deleted: 1 });
    expect(existsSync(join(first.outputDir, "9999999.json"))).toBe(false);
  });

  it("refuses to write when too few postal codes are produced", async () => {
    const outDir = join(work, "dist");
    await expect(
      build({
        outDir,
        localFiles: {
          kenAll: fixture("utf_ken_all.csv"),
          romaji: fixture("KEN_ALL_ROME.CSV"),
          jigyosyo: fixture("JIGYOSYO.CSV"),
        },
        minPostalCodes: 100_000,
      }),
    ).rejects.toThrow(/refusing to write/);
    expect(existsSync(outDir)).toBe(false);
  });
});

describe("sources", () => {
  it("maps Shift_JIS ～ and － to the characters used by utf_ken_all.csv", () => {
    // "～－" in Shift_JIS
    expect(decode(new Uint8Array([0x81, 0x60, 0x81, 0x7c]), "shift_jis")).toBe("\u301c\u2212");
  });

  it("rejects bytes that are not valid in the declared encoding", () => {
    expect(() => decode(new Uint8Array([0xff, 0xfe, 0xfd]), "utf-8")).toThrow();
  });

  it("requires exactly one CSV file in a zip", () => {
    const zip = zipSync({ "a.csv": new Uint8Array([0x61]), "b.csv": new Uint8Array([0x62]) });
    expect(() => extractCsv(zip, "test.zip")).toThrow(/expected one CSV/);
  });
});
