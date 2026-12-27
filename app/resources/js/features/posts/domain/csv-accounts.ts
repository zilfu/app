import { type PlatformId, platformNetworkName } from "@/shared/platforms/registry";
import type { Account } from "@/shared/types";
import {
  type Column,
  columnOf,
  type CsvTable,
  isTrue,
  networkFromText,
  words,
} from "./csv-columns";

/** Where a post goes, as the file writes it. */
export type Source = {
  key: string;
  /** Empty when the file names no account. */
  account: string;
  /** Null when the file names no network, and "other" for one that Zilfu doesn't have. */
  network: PlatformId | "other" | null;
  label: string;
};

/** The chosen accounts of each source, by its key. */
export type AccountMatches = Record<string, string[]>;

/** The source of every post in a file without accounts. */
export const EVERY_POST: Source = { key: "", account: "", network: null, label: "All posts" };

function split(value: string, pattern: RegExp): string[] {
  return value
    .split(pattern)
    .map((part) => {
      return part.trim();
    })
    .filter(Boolean);
}

function toSource(account: string, network: string): Source {
  const id = network === "" ? networkFromLongName(account) : (networkFromText(network) ?? "other");
  const networkLabel = id === null ? "" : id === "other" ? network : platformNetworkName(id);

  return {
    key: `${words(account)}|${id === "other" ? words(network) : (id ?? "")}`,
    account,
    network: id,
    label:
      account && networkLabel && network
        ? `${account} (${networkLabel})`
        : account || networkLabel || EVERY_POST.label,
  };
}

/** Get the network inside an account's name. "x" or "ig" could be part of a real name. */
function networkFromLongName(account: string): PlatformId | null {
  return words(account)
    .split(" ")
    .some((word) => {
      return word.length > 2 && networkFromText(word) !== null;
    })
    ? networkFromText(account)
    : null;
}

/** Get where a record goes. Empty when its network columns are all FALSE. */
export function sourcesOf(cells: string[], columns: Column[]): Source[] {
  const account = cells[columnOf(columns, "account")] ?? "";

  const flags = columns.filter((column) => {
    return column.role.startsWith("flag:");
  });

  if (flags.length > 0) {
    return flags
      .filter((column) => {
        return isTrue(cells[column.index] ?? "");
      })
      .map((column) => {
        return toSource(account, column.role.slice("flag:".length));
      });
  }

  const accounts = split(account, /[;|\n]/);
  const networks = split(cells[columnOf(columns, "network")] ?? "", /[;|\n,]/);

  if (accounts.length === 0 && networks.length === 0) {
    return [EVERY_POST];
  }

  if (networks.length === 0) {
    return accounts.map((name) => {
      return toSource(name, "");
    });
  }

  if (accounts.length === 0) {
    return networks.map((name) => {
      return toSource("", name);
    });
  }

  return accounts.length === networks.length
    ? accounts.map((name, index) => {
        return toSource(name, networks[index]);
      })
    : accounts.flatMap((name) => {
        return networks.map((network) => {
          return toSource(name, network);
        });
      });
}

/** Get every source of the file, with the number of its records. */
export function listSources(table: CsvTable, columns: Column[]): (Source & { count: number })[] {
  const sources = new Map<string, Source & { count: number }>();

  table.records.forEach(({ cells }) => {
    sourcesOf(cells, columns).forEach((source) => {
      const known = sources.get(source.key);

      sources.set(source.key, { ...source, count: (known?.count ?? 0) + 1 });
    });
  });

  return [...sources.values()];
}

function squash(text: string): string {
  return words(text).replaceAll(" ", "");
}

/**
 * Find the account of each source.
 *
 * Only a single match counts, because a wrong account would publish for the wrong
 * client. The rest is left for the user to choose.
 */
export function matchAccounts(sources: Source[], accounts: Account[]): AccountMatches {
  return Object.fromEntries(
    sources.map((source) => {
      const candidates = accounts.filter((account) => {
        return source.network === null || account.social === source.network;
      });

      const names = new Set(
        [
          squash(source.account),
          // Such as "acme (Instagram)".
          squash(
            words(source.account)
              .split(" ")
              .filter((word) => {
                return networkFromText(word) === null;
              })
              .join(""),
          ),
        ].filter(Boolean),
      );

      const byName = candidates.filter((account) => {
        return names.has(squash(account.handler)) || names.has(squash(account.display_name));
      });

      if (byName.length === 1) {
        return [source.key, [String(byName[0].id)]];
      }

      const rivals = sources.filter((other) => {
        return other.network === source.network;
      });

      const onlyChoice =
        byName.length === 0 &&
        candidates.length === 1 &&
        rivals.length === 1 &&
        (source.network !== null || source.account === "");

      return [source.key, onlyChoice ? [String(candidates[0].id)] : []];
    }),
  );
}
