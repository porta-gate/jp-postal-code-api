import type { PostalAddress } from "./ken-all.ts";
import type { RomajiAddress } from "./romaji.ts";
import { type Address, type ApiResource, isEmptyUnit, sameUnit } from "./types.ts";

export interface AssembleInput {
  kenAll: Iterable<PostalAddress>;
  romaji: Iterable<RomajiAddress>;
  jigyosyo: Iterable<PostalAddress>;
}

export interface AssembleResult {
  resources: Map<string, ApiResource>;
  stats: {
    kenAllAddresses: number;
    jigyosyoAddresses: number;
    romajiMatched: number;
    romajiUnmatched: number;
  };
}

function sameAddress(a: Address, b: Address): boolean {
  return a.prefectureCode === b.prefectureCode && sameUnit(a.ja, b.ja) && sameUnit(a.kana, b.kana);
}

/**
 * Adds a KEN_ALL address to the list for its postal code.
 *
 * Several rows of one postal code can describe the same city, some with a town and some without
 * (for example `以下に掲載がない場合` or a list of towns that was cleared). As in
 * ttskch/jp-postal-code-api, the address with a town wins over the one without.
 */
function addTownAddress(addresses: Address[], address: Address): boolean {
  for (let i = 0; i < addresses.length; i++) {
    const existing = addresses[i] as Address;
    if (sameAddress(existing, address)) return false;
    if (
      existing.ja.prefecture !== address.ja.prefecture ||
      existing.ja.address1 !== address.ja.address1
    ) {
      continue;
    }
    if (existing.ja.address2 === "" && address.ja.address2 !== "") {
      addresses[i] = address;
      return true;
    }
    if (existing.ja.address2 !== "" && address.ja.address2 === "") return false;
  }
  addresses.push(address);
  return true;
}

/**
 * Combines KEN_ALL, KEN_ALL_ROME and JIGYOSYO into one resource per postal code.
 * English notation is attached only when the romaji row's Japanese notation matches exactly.
 */
export function assemble(input: AssembleInput): AssembleResult {
  const resources = new Map<string, ApiResource>();
  const resourceFor = (postalCode: string): ApiResource => {
    let resource = resources.get(postalCode);
    if (resource === undefined) {
      resource = { postalCode, addresses: [] };
      resources.set(postalCode, resource);
    }
    return resource;
  };

  let kenAllAddresses = 0;
  for (const { postalCode, address } of input.kenAll) {
    if (addTownAddress(resourceFor(postalCode).addresses, address)) kenAllAddresses++;
  }

  let romajiMatched = 0;
  let romajiUnmatched = 0;
  for (const romaji of input.romaji) {
    const target = resources
      .get(romaji.postalCode)
      ?.addresses.find(
        (a) =>
          a.prefectureCode === romaji.prefectureCode &&
          sameUnit(a.ja, romaji.ja) &&
          isEmptyUnit(a.en),
      );
    if (target === undefined) {
      romajiUnmatched++;
      continue;
    }
    target.en = romaji.en;
    romajiMatched++;
  }

  let jigyosyoAddresses = 0;
  for (const { postalCode, address } of input.jigyosyo) {
    const { addresses } = resourceFor(postalCode);
    if (addresses.some((a) => sameAddress(a, address))) continue;
    addresses.push(address);
    jigyosyoAddresses++;
  }

  return {
    resources: new Map([...resources].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    stats: { kenAllAddresses, jigyosyoAddresses, romajiMatched, romajiUnmatched },
  };
}
