import { Button } from "@zilfu/design/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { ChevronDownIcon, ListFilterIcon } from "lucide-react";
import { AccountAvatar } from "@/components/account-avatar";
import { cn } from "@/shared/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
  /** The account behind the option, shown with its avatar. */
  account?: { avatar?: string | null; name: string; social?: string | null };
  icon?: React.ComponentType<{ className?: string }>;
}

/** A dropdown to pick several options. An empty selection means all of them. */
export function MultiSelectFilter({
  options,
  selected,
  onChange,
  allLabel,
  noun,
  className,
  contentClassName,
}: {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  allLabel: string;
  noun: string;
  className?: string;
  contentClassName?: string;
}) {
  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((v) => {
            return v !== value;
          })
        : [...selected, value],
    );
  };

  const label =
    selected.length === 0
      ? allLabel
      : selected.length === 1
        ? (options.find((o) => {
            return o.value === selected[0];
          })?.label ?? `1 ${noun}`)
        : `${selected.length} ${noun}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={cn("max-w-56 gap-1.5 font-normal", className)}>
          <ListFilterIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{label}</span>
          <ChevronDownIcon className="size-3.5 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className={cn("w-56", contentClassName)} align="end">
        <DropdownMenuCheckboxItem
          checked={selected.length === 0}
          onCheckedChange={() => {
            return selected.length > 0 && onChange([]);
          }}
          onSelect={(e) => {
            return e.preventDefault();
          }}
        >
          {allLabel}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {options.map((option) => {
          const OptionIcon = option.icon;

          return (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={selected.includes(option.value)}
              onCheckedChange={() => {
                return toggle(option.value);
              }}
              onSelect={(e) => {
                return e.preventDefault();
              }}
            >
              {option.account && (
                <AccountAvatar
                  social={option.account.social}
                  src={option.account.avatar}
                  name={option.account.name}
                  size="xs"
                />
              )}
              <span className="truncate">{option.label}</span>
              {OptionIcon && (
                <OptionIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
              )}
            </DropdownMenuCheckboxItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
