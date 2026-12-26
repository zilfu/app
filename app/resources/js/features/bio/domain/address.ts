/** The same rule as the server's. */
const ADDRESS_PATTERN = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/;

export const ADDRESS_MAX_LENGTH = 100;

export function isAddress(value: string): boolean {
  return value.length <= ADDRESS_MAX_LENGTH && ADDRESS_PATTERN.test(value);
}

/** Drop what an address can't contain, while it is being typed. */
export function cleanAddress(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "");
}

/** Get an address from a name, such as "cafe-lumen" from "Café Lumen". */
export function suggestAddress(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, ADDRESS_MAX_LENGTH)
    .replace(/^-+|-+$/g, "");
}
