/** One notation (Japanese, kana or English) of an address. Field names follow ttskch/jp-postal-code-api v1. */
export interface AddressUnit {
  prefecture: string;
  address1: string;
  address2: string;
  address3: string;
  address4: string;
}

export interface Address {
  prefectureCode: string;
  ja: AddressUnit;
  kana: AddressUnit;
  en: AddressUnit;
}

/** The body of `/api/v1/{postalCode}.json`. */
export interface ApiResource {
  postalCode: string;
  addresses: Address[];
}

export function addressUnit(
  prefecture = "",
  address1 = "",
  address2 = "",
  address3 = "",
  address4 = "",
): AddressUnit {
  return { prefecture, address1, address2, address3, address4 };
}

export function sameUnit(a: AddressUnit, b: AddressUnit): boolean {
  return (
    a.prefecture === b.prefecture &&
    a.address1 === b.address1 &&
    a.address2 === b.address2 &&
    a.address3 === b.address3 &&
    a.address4 === b.address4
  );
}

export function isEmptyUnit(unit: AddressUnit): boolean {
  return sameUnit(unit, addressUnit());
}
