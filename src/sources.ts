import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";

const BASE_URL = "https://www.post.japanpost.jp/service/search/zipcode/download";

export interface DataSource {
  name: string;
  url: string;
  encoding: "utf-8" | "shift_jis";
}

/** Japan Post download files. See README for the pages that link to them. */
export const SOURCES = {
  /** 住所の郵便番号（1レコード1行、UTF-8形式） */
  kenAll: { name: "utf_ken_all", url: `${BASE_URL}/utf/zip/utf_ken_all.zip`, encoding: "utf-8" },
  /** 住所の郵便番号（読み仮名データの促音・拗音を小書きで表記するもの、Shift_JIS） */
  kenAllLegacy: {
    name: "ken_all",
    url: `${BASE_URL}/kogaki/zip/ken_all.zip`,
    encoding: "shift_jis",
  },
  /** 住所の郵便番号（ローマ字、Shift_JIS） */
  romaji: {
    name: "KEN_ALL_ROME",
    url: `${BASE_URL}/roman/KEN_ALL_ROME.zip`,
    encoding: "shift_jis",
  },
  /** 事業所の個別郵便番号（Shift_JIS） */
  jigyosyo: { name: "jigyosyo", url: `${BASE_URL}/office/zip/jigyosyo.zip`, encoding: "shift_jis" },
} as const satisfies Record<string, DataSource>;

export interface LoadedSource {
  name: string;
  /** URL or local path the data was read from. */
  origin: string;
  /** `Last-Modified` of the download, when known. */
  lastModified: string | null;
  text: string;
}

const USER_AGENT = "jp-postal-code-api (+https://github.com/porta-gate/jp-postal-code-api)";

function isZip(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

/** Returns the bytes of the single CSV file inside a zip archive. */
export function extractCsv(zip: Uint8Array, label: string): Uint8Array {
  const entries = unzipSync(zip, { filter: (file) => /\.csv$/i.test(file.name) });
  const names = Object.keys(entries);
  if (names.length !== 1) {
    throw new Error(`${label}: expected one CSV file in the zip, found ${names.length}`);
  }
  return entries[names[0] as string] as Uint8Array;
}

/**
 * The WHATWG Shift_JIS decoder maps 0x8160 and 0x817C to U+FF5E (～) and U+FF0D (－), while
 * utf_ken_all.csv uses U+301C (〜) and U+2212 (−). Using the UTF-8 file's characters keeps the
 * three files comparable (romaji rows are matched by their Japanese text).
 */
const SHIFT_JIS_TO_UTF8_FILE: ReadonlyMap<string, string> = new Map([
  ["\uff5e", "\u301c"],
  ["\uff0d", "\u2212"],
]);

/** Decodes CSV bytes. Undecodable bytes are an error so that corrupt data never gets published. */
export function decode(bytes: Uint8Array, encoding: DataSource["encoding"]): string {
  const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
  if (encoding !== "shift_jis") return text;
  return text.replace(/[\uff5e\uff0d]/g, (ch) => SHIFT_JIS_TO_UTF8_FILE.get(ch) ?? ch);
}

async function download(
  url: string,
  attempts = 3,
): Promise<{ bytes: Uint8Array; lastModified: string | null }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!isZip(bytes)) {
        throw new Error(`not a zip file (content-type: ${response.headers.get("content-type")})`);
      }
      return { bytes, lastModified: response.headers.get("last-modified") };
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise((r) => setTimeout(r, attempt * 5_000));
    }
  }
  throw new Error(`Failed to download ${url}: ${String(lastError)}`, { cause: lastError });
}

/**
 * Loads one data source, either from Japan Post or from a local `.zip` / `.csv` file.
 * A local CSV file must be in the source's original encoding.
 */
export async function loadSource(source: DataSource, localPath?: string): Promise<LoadedSource> {
  if (localPath !== undefined) {
    const bytes = new Uint8Array(await readFile(localPath));
    const csv = isZip(bytes) ? extractCsv(bytes, localPath) : bytes;
    return {
      name: source.name,
      origin: localPath,
      lastModified: null,
      text: decode(csv, source.encoding),
    };
  }
  const { bytes, lastModified } = await download(source.url);
  return {
    name: source.name,
    origin: source.url,
    lastModified,
    text: decode(extractCsv(bytes, source.url), source.encoding),
  };
}
