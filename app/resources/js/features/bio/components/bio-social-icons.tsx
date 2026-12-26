import { Button } from "@zilfu/design/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { Switch } from "@zilfu/design/switch";
import { EllipsisIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import type { Account } from "@/shared/types";
import { platformIcon, platformLabel, platformTile } from "../domain/social-platforms";
import { displayUrl } from "../domain/urls";
import { isIconOf, type SocialIcon, type useSocialIcons } from "../use-cases/use-social-icons";
import { BioPanel } from "./bio-layout";
import { SocialIconDialog } from "./social-icon-dialog";
import { arrayMove, SortableItem, SortableList } from "./sortable-list";

interface Props extends ReturnType<typeof useSocialIcons> {
  /** The connected accounts, which are switched on and off instead of added. */
  accounts: Account[];
}

export function BioSocialIcons({
  icons,
  error,
  change,
  add,
  hasIcon,
  toggleAccount,
  accounts,
}: Props) {
  const [target, setTarget] = useState<SocialIcon | "new" | null>(null);

  const withProfile = accounts.filter((account) => {
    return account.profile_url;
  });

  const hidden = withProfile.filter((account) => {
    return !hasIcon(account);
  });

  return (
    <section aria-labelledby="bio-social-icons" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="bio-social-icons" className="text-sm font-medium">
          Social icons
        </h2>
        <Button
          type="button"
          variant="outline"
          aria-label="Add a social icon"
          onClick={() => {
            return setTarget("new");
          }}
        >
          <PlusIcon />
          Add
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-[0.8125rem] text-destructive">
          {error}
        </p>
      )}

      {icons.length + hidden.length > 0 && (
        <BioPanel className="divide-y">
          <SortableList
            ids={icons.map((icon) => {
              return icon.id;
            })}
            onReorder={(oldIndex, newIndex) => {
              return change(arrayMove(icons, oldIndex, newIndex));
            }}
            className="flex flex-col divide-y"
          >
            {icons.map((icon) => {
              const account = withProfile.find((option) => {
                return isIconOf(icon, option);
              });

              return (
                <SortableItem
                  key={icon.id}
                  id={icon.id}
                  className="h-15 gap-1.5 rounded-xl pr-4 pl-2"
                >
                  <IconRow
                    platform={icon.platform}
                    name={account ? handle(account) : displayUrl(icon.url)}
                  >
                    {account ? (
                      <AccountSwitch account={account} checked onToggle={toggleAccount} />
                    ) : (
                      <IconMenu
                        label={platformLabel(icon.platform)}
                        onEdit={() => {
                          return setTarget(icon);
                        }}
                        onRemove={() => {
                          return change(
                            icons.filter((other) => {
                              return other.id !== icon.id;
                            }),
                          );
                        }}
                      />
                    )}
                  </IconRow>
                </SortableItem>
              );
            })}
          </SortableList>
          {hidden.map((account) => {
            return (
              <div key={account.id} className="flex h-15 items-center pr-4 pl-8.5">
                <IconRow platform={account.social} name={handle(account)} isHidden>
                  <AccountSwitch account={account} checked={false} onToggle={toggleAccount} />
                </IconRow>
              </div>
            );
          })}
        </BioPanel>
      )}

      <SocialIconDialog
        target={target}
        onClose={() => {
          return setTarget(null);
        }}
        onAdd={add}
        onSave={(id, url) => {
          return change(
            icons.map((icon) => {
              return icon.id === id ? { ...icon, url } : icon;
            }),
          );
        }}
      />
    </section>
  );
}

function handle(account: Account): string {
  return account.handler ? `@${account.handler}` : account.display_name;
}

function IconRow({
  platform,
  name,
  isHidden,
  children,
}: {
  platform: string;
  name: string;
  isHidden?: boolean;
  children: ReactNode;
}) {
  const Icon = platformIcon(platform);

  return (
    <>
      <span className={cn("flex min-w-0 flex-1 items-center gap-3.5", isHidden && "opacity-50")}>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg text-white",
            platformTile(platform),
          )}
        >
          <Icon className="size-4.5" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{platformLabel(platform)}</span>
          <span className="truncate text-[0.8125rem] text-muted-foreground">{name}</span>
        </span>
      </span>
      {children}
    </>
  );
}

function AccountSwitch({
  account,
  checked,
  onToggle,
}: {
  account: Account;
  checked: boolean;
  onToggle: (account: Account) => void;
}) {
  return (
    <Switch
      size="sm"
      aria-label={`Show ${handle(account)} on ${platformLabel(account.social)}`}
      checked={checked}
      onCheckedChange={() => {
        return onToggle(account);
      }}
    />
  );
}

function IconMenu({
  label,
  onEdit,
  onRemove,
}: {
  label: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mr-1.5"
          aria-label={`More for ${label}`}
        >
          <EllipsisIcon className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-32">
        <DropdownMenuItem onSelect={onEdit}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={onRemove}>
          <Trash2Icon />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
