import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@zilfu/design/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { Select } from "@zilfu/design/select";
import { ChevronDownIcon } from "lucide-react";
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

  // Nothing fits a network that isn't connected, but the user may still want another one.
  const sameNetwork = accounts.filter((account) => {
    return account.social === source.network;
  });

  const options = sameNetwork.length > 0 ? sameNetwork : accounts;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          aria-label={`Accounts for ${source.label}`}
          className={cn(
            "h-9 w-full justify-start gap-2 font-normal",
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
          <ChevronDownIcon className="ml-auto size-3.5 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-64">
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
export function CsvAccountsCard({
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
    <Card>
      <CardHeader>
        <CardTitle>Accounts</CardTitle>
        <CardDescription>
          Choose where the posts go. Rows without an account are left out.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {accounts.length === 0 && (
          <p className="text-sm">
            No accounts are connected yet.{" "}
            <Link href="/settings/accounts" className="text-primary hover:underline">
              Connect one first
            </Link>
            .
          </p>
        )}
        <ul className="flex flex-col divide-y">
          {sources.map((source) => {
            return (
              <li
                key={source.key}
                className="grid items-center gap-2 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-2 sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{source.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {source.count === 1 ? "1 row" : `${source.count} rows`} in your file
                  </p>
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
        </ul>
        {unmatched > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            {unmatched === 1 ? "1 row has" : `${unmatched} rows have`} no account yet.
          </p>
        )}
        {pinterest.map((account) => {
          const id = String(account.id);

          return (
            <div key={id} className="grid items-center gap-2 border-t pt-4 sm:grid-cols-2 sm:gap-6">
              <p className="font-medium">Pinterest board for {account.display_name}</p>
              {boards[id]?.length === 0 ? (
                <p className="text-sm text-muted-foreground">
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
            </div>
          );
        })}
        {hasYouTube && (
          <p className="text-sm text-muted-foreground">
            YouTube videos are imported as Private. Change a post before it goes out to make its
            video public.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
