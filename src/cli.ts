import { parseArgs } from "node:util";
import { build } from "./build.ts";

const USAGE = `Usage: pnpm build:data [options]

Downloads Japan Post's postal code data and writes {out-dir}/api/v1/{postalCode}.json.

Options:
  --out-dir <dir>           Output root (default: dist)
  --ken-all <path>          Local utf_ken_all.zip/.csv (or ken_all with --legacy-ken-all)
  --romaji <path>           Local KEN_ALL_ROME.zip/.csv
  --jigyosyo <path>         Local jigyosyo.zip/.csv
  --legacy-ken-all          Use the Shift_JIS ken_all.zip instead of utf_ken_all.zip
  --min-postal-codes <n>    Fail without writing if fewer codes are produced (default: 100000)
  -h, --help                Show this help
`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      "out-dir": { type: "string", default: "dist" },
      "ken-all": { type: "string" },
      romaji: { type: "string" },
      jigyosyo: { type: "string" },
      "legacy-ken-all": { type: "boolean", default: false },
      "min-postal-codes": { type: "string", default: "100000" },
      help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
  });

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }

  const minPostalCodes = Number(values["min-postal-codes"]);
  if (!Number.isInteger(minPostalCodes) || minPostalCodes < 0) {
    throw new Error(`--min-postal-codes must be a non-negative integer`);
  }

  const localFiles: { kenAll?: string; romaji?: string; jigyosyo?: string } = {};
  if (values["ken-all"] !== undefined) localFiles.kenAll = values["ken-all"];
  if (values.romaji !== undefined) localFiles.romaji = values.romaji;
  if (values.jigyosyo !== undefined) localFiles.jigyosyo = values.jigyosyo;

  const started = Date.now();
  const result = await build({
    outDir: values["out-dir"],
    localFiles,
    legacyKenAll: values["legacy-ken-all"],
    minPostalCodes,
  });

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    [
      `Built ${result.postalCodes} postal codes into ${result.outputDir} in ${seconds}s`,
      `  files: ${result.written} written, ${result.unchanged} unchanged, ${result.deleted} deleted`,
      `  addresses: ${result.stats.kenAllAddresses} from KEN_ALL, ${result.stats.jigyosyoAddresses} from JIGYOSYO`,
      `  romaji: ${result.stats.romajiMatched} matched, ${result.stats.romajiUnmatched} unmatched`,
    ].join("\n"),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
