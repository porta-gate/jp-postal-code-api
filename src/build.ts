import { join } from "node:path";
import { assemble } from "./assemble.ts";
import { parseCsv } from "./csv.ts";
import { jigyosyoAddress } from "./jigyosyo.ts";
import { kenAllAddress, readKenAll } from "./ken-all.ts";
import { readRomaji, romajiAddress } from "./romaji.ts";
import { type DataSource, type LoadedSource, loadSource, SOURCES } from "./sources.ts";
import { type WriteResult, writeResources } from "./writer.ts";

export interface BuildOptions {
  /** Output root. Files go to `{outDir}/api/v1/`. */
  outDir: string;
  /** Local `.zip` or `.csv` files to use instead of downloading. */
  localFiles?: { kenAll?: string; romaji?: string; jigyosyo?: string };
  /** Use the Shift_JIS `ken_all.zip` instead of the UTF-8 `utf_ken_all.zip`. */
  legacyKenAll?: boolean;
  /** Refuse to write when fewer postal codes than this were produced. */
  minPostalCodes: number;
  /** Injectable for tests. */
  load?: (source: DataSource, localPath?: string) => Promise<LoadedSource>;
  now?: () => Date;
}

export interface BuildResult extends WriteResult {
  postalCodes: number;
  stats: ReturnType<typeof assemble>["stats"];
  outputDir: string;
}

const POSTAL_CODE = /^\d{7}$/;

export async function build(options: BuildOptions): Promise<BuildResult> {
  const load = options.load ?? loadSource;
  const kenAllSource = options.legacyKenAll ? SOURCES.kenAllLegacy : SOURCES.kenAll;
  const [kenAll, romaji, jigyosyo] = await Promise.all([
    load(kenAllSource, options.localFiles?.kenAll),
    load(SOURCES.romaji, options.localFiles?.romaji),
    load(SOURCES.jigyosyo, options.localFiles?.jigyosyo),
  ]);

  const { resources, stats } = assemble({
    kenAll: readKenAll(parseCsv(kenAll.text)).map(kenAllAddress),
    romaji: readRomaji(parseCsv(romaji.text)).map(romajiAddress),
    jigyosyo: Array.from(parseCsv(jigyosyo.text), jigyosyoAddress),
  });

  for (const postalCode of resources.keys()) {
    if (!POSTAL_CODE.test(postalCode)) {
      throw new Error(`Invalid postal code in source data: ${JSON.stringify(postalCode)}`);
    }
  }
  if (resources.size < options.minPostalCodes) {
    throw new Error(
      `Only ${resources.size} postal codes were produced (minimum ${options.minPostalCodes}); refusing to write`,
    );
  }

  const meta = {
    generatedAt: (options.now?.() ?? new Date()).toISOString(),
    postalCodes: resources.size,
    sources: [kenAll, romaji, jigyosyo].map(({ name, origin, lastModified }) => ({
      name,
      url: origin.startsWith("https://") ? origin : null,
      lastModified,
    })),
  };

  const outputDir = join(options.outDir, "api", "v1");
  const written = writeResources(outputDir, resources, meta);
  return { ...written, postalCodes: resources.size, stats, outputDir };
}
