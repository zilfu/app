import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { Select } from "@zilfu/design/select";
import { ChevronsUpDownIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Account } from "@/shared/types";
import type { AccountMatches, Source } from "../domain/csv-accounts";
import type { Board } from "../hooks/use-composer-accounts";
import { ComposerAccountAvatar } from "./composer-accounts";

function AccountPicker({
  source,
  accounts,
  selected,
  onChange,
}: {
  source: Source;
  accounts: Account[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const chosen = accounts.filter((account) => {
    return selected.includes(String(account.id));
  });

  const sameNetwork = accounts.filter((account) => {
    return account.social === source.network;
  });

  // Nothing fits a network that isn't connected, but the user may still want another one.
  const options = sameNetwork.length > 0 ? sameNetwork : accounts;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          aria-label={`Accounts for ${source.label}`}
          className={cn(
            "w-full justify-start gap-2 font-normal",
            chosen.length === 0 && "text-muted-foreground",
          )}
        >
          {chosen.slice(0, 4).map((account) => {
            return <ComposerAccountAvatar key={account.id} account={account} size="2xs" />;
          })}
          <span className="truncate">
            {chosen.length === 0
              ? "Choose accounts"
              : chosen.length === 1
                ? chosen[0].display_name
                : `${chosen.length} accounts`}
          </span>
          <ChevronsUpDownIcon className="ml-auto size-3.5 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="max-h-80 w-(--radix-dropdown-menu-trigger-width) min-w-64"
      >
        {options.map((account) => {
          const id = String(account.id);

          return (
            <DropdownMenuCheckboxItem
              key={id}
              checked={selected.includes(id)}
              onCheckedChange={(checked) => {
                return onChange(
                  checked
                    ? [...selected, id]
                    : selected.filter((value) => {
                        return value !== id;
                      }),
                );
              }}
              onSelect={(event) => {
                return event.preventDefault();
              }}
            >
              <ComposerAccountAvatar account={account} size="xs" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{account.display_name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {account.disconnected_at
                    ? "Needs reconnecting"
                    : platformNetworkName(account.social)}
                </span>
              </span>
            </DropdownMenuCheckboxItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Connects the accounts of the file to the ones in Zilfu. */
export function CsvImportAccounts({
  sources,
  accounts,
  matches,
  unmatched,
  onChange,
  boards,
  chosenBoards,
  onBoardChange,
}: {
  sources: (Source & { count: number })[];
  accounts: Account[];
  matches: AccountMatches;
  /** The rows that have no account yet. */
  unmatched: number;
  onChange: (key: string, ids: string[]) => void;
  boards: Record<string, Board[]>;
  chosenBoards: Record<string, string>;
  onBoardChange: (accountId: string, boardId: string) => void;
}) {
  const used = accounts.filter((account) => {
    return Object.values(matches).some((ids) => {
      return ids.includes(String(account.id));
    });
  });

  const pinterest = used.filter((account) => {
    return account.social === "pinterest";
  });

  const hasYouTube = used.some((account) => {
    return account.social === "youtube";
  });

  return (
    <div className="flex flex-col gap-4">
      {accounts.length === 0 && (
        <p className="text-sm">
          No accounts are connected yet.{" "}
          <Link href="/settings/accounts" className="text-primary hover:underline">
            Connect one first
          </Link>
          .
        </p>
      )}
      <ul className="flex flex-col gap-4">
        {sources.map((source) => {
          return (
            <li key={source.key} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-medium">{source.label}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {source.count === 1 ? "1 row" : `${source.count} rows`}
                </span>
              </div>
              <AccountPicker
                source={source}
                accounts={accounts}
                selected={matches[source.key] ?? []}
                onChange={(ids) => {
                  return onChange(source.key, ids);
                }}
              />
            </li>
          );
        })}
        {pinterest.map((account) => {
          const id = String(account.id);

          return (
            <li key={id} className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Board for {account.display_name}</span>
              {boards[id]?.length === 0 ? (
                <p className="text-muted-foreground">
                  No boards found. Create a board on Pinterest first.
                </p>
              ) : (
                <Select
                  value={chosenBoards[id]}
                  onValueChange={(boardId) => {
                    return onBoardChange(id, boardId);
                  }}
                  disabled={!boards[id]}
                  options={(boards[id] ?? []).map((board) => {
                    return { value: board.id, label: board.name };
                  })}
                  placeholder={boards[id] ? "Select a board" : "Loading boards…"}
                  aria-label={`Board for ${account.display_name}`}
                  className="w-full"
                />
              )}
            </li>
          );
        })}
      </ul>
      {unmatched > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          {unmatched === 1 ? "1 row has" : `${unmatched} rows have`} no account yet.
        </p>
      )}
      {hasYouTube && (
        <p className="text-sm text-muted-foreground">
          YouTube videos are imported as Private. You can change that in each post.
        </p>
      )}
    </div>
  );
}
