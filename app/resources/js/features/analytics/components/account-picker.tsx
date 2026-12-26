import { router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@zilfu/design/command";
import { Popover, PopoverContent, PopoverTrigger } from "@zilfu/design/popover";
import { ChevronsUpDownIcon } from "lucide-react";
import { useState } from "react";
import { AccountAvatar } from "@/components/account-avatar";
import type { Account } from "@/shared/types";
import { ANALYTICS_RELOAD_PROPS } from "../domain/format";

/** Picks the account the page reports on. */
export function AccountPicker({
  accounts,
  accountId,
  from,
  to,
  onChange,
}: {
  accounts: Account[];
  accountId: number | null;
  from?: string;
  to?: string;
  /** Replaces the reload of the analytics page. */
  onChange?: (accountId: number) => void;
}) {
  const [open, setOpen] = useState(false);

  const selectedAccount = accounts.find((account) => {
    return account.id === accountId;
  });

  /** The sort and the page don't carry over, because each platform has its own metrics. */
  const select = (next: string) => {
    const params: Record<string, string> = { account_id: next };

    if (from && to) {
      params.from = from;
      params.to = to;
    }

    router.get("/analytics", params, {
      preserveState: true,
      preserveScroll: true,
      only: ANALYTICS_RELOAD_PROPS,
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Account"
          aria-expanded={open}
          // Keeps the button pressed while the list is open.
          className="w-56 justify-between font-normal aria-expanded:translate-y-[2px] aria-expanded:shadow-none"
        >
          {selectedAccount ? (
            <span className="flex min-w-0 items-center gap-2">
              <AccountAvatar
                social={selectedAccount.social}
                src={selectedAccount.avatar}
                name={selectedAccount.display_name}
                size="2xs"
              />
              <span className="truncate">{selectedAccount.display_name}</span>
            </span>
          ) : (
            <span className="truncate text-muted-foreground">Select an account</span>
          )}
          <ChevronsUpDownIcon data-icon="inline-end" className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder="Search accounts..." />
          <CommandList className="max-h-64">
            <CommandEmpty>No accounts found.</CommandEmpty>
            <CommandGroup>
              {accounts.map((account) => {
                return (
                  <CommandItem
                    key={account.id}
                    value={`${account.display_name} ${account.handler} ${account.social} ${account.id}`}
                    data-checked={account.id === accountId}
                    onSelect={() => {
                      if (onChange) {
                        onChange(account.id);
                      } else {
                        select(String(account.id));
                      }

                      setOpen(false);
                    }}
                  >
                    <AccountAvatar
                      social={account.social}
                      src={account.avatar}
                      name={account.display_name}
                      size="xs"
                    />
                    <span className="truncate">{account.display_name}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
