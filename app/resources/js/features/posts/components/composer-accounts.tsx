import { Button } from "@zilfu/design/button";
import { Field, FieldLabel } from "@zilfu/design/field";
import {
  AlertTriangleIcon,
  CheckCheckIcon,
  CheckIcon,
  CircleCheckIcon,
  LayersIcon,
  PencilLineIcon,
  XIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { AccountAvatar, type AccountAvatarSize } from "@/components/account-avatar";
import { cn } from "@/shared/lib/utils";
import { PLATFORMS } from "@/shared/platforms/registry";
import type { Account, Media } from "@/shared/types";
import type { ComposerMarks } from "../domain/composer-errors";
import { ComposerPreview } from "./composer-preview";
import { StoryPreview } from "./story-preview";

export function ComposerAccountAvatar({
  account,
  size = "md",
}: {
  account: Account;
  size?: AccountAvatarSize;
}) {
  return (
    <AccountAvatar
      social={account.social}
      src={account.avatar}
      name={account.display_name}
      size={size}
    />
  );
}

/**
 * Picks the accounts the post goes to.
 *
 * Only their avatars are shown. The name is in the tooltip and is read by screen readers.
 */
export function ComposerAccountPicker({
  accounts,
  selectedIds,
  onToggle,
  onSelect,
  marks,
}: {
  accounts: Account[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  /** Replaces the whole selection. */
  onSelect: (ids: string[]) => void;
  /** The errors to mark, by account id. `shared` marks every account. */
  marks: { shared: ComposerMarks; byAccount: Record<string, ComposerMarks> };
}) {
  const markFor = (account: Account) => {
    return marks.byAccount[String(account.id)]?.account ?? marks.shared.account;
  };

  /** The error of the whole group, or the first of an account. */
  const groupMark =
    marks.shared.account ??
    accounts.map(markFor).find((m) => {
      return m !== undefined;
    });

  const allSelected = accounts.every((account) => {
    return selectedIds.includes(String(account.id));
  });

  const selectAll = () => {
    onSelect(
      allSelected
        ? []
        : accounts.map((account) => {
            return String(account.id);
          }),
    );
  };

  return (
    <Field data-invalid={groupMark !== undefined}>
      <FieldLabel className="sr-only">Post to</FieldLabel>
      {/* Without a role, screen readers would ignore the ARIA attributes. */}
      <div
        role="group"
        aria-label="Post to"
        aria-describedby={groupMark}
        className={cn(
          // An outline keeps the row aligned with the rest of the form.
          "flex flex-wrap items-center gap-3 rounded-lg",
          groupMark !== undefined && "outline-2 outline-offset-[6px] outline-destructive/70",
        )}
      >
        {accounts.map((account) => {
          const selected = selectedIds.includes(String(account.id));
          const label = `${account.display_name} (@${account.handler})`;
          const mark = markFor(account);

          return (
            <button
              key={account.id}
              type="button"
              role="checkbox"
              aria-checked={selected}
              aria-invalid={mark !== undefined}
              aria-describedby={mark}
              aria-label={label}
              title={label}
              onClick={() => {
                return onToggle(String(account.id));
              }}
              className={cn(
                // An inline box would stretch the ring into an oval.
                "relative flex cursor-pointer rounded-full transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected
                  ? "opacity-100 ring-2 ring-primary ring-offset-2 ring-offset-background grayscale-0 [&_[data-slot=account-avatar-badge]]:ring-2 [&_[data-slot=account-avatar-badge]]:ring-background"
                  : "opacity-40 grayscale hover:opacity-75 hover:grayscale-0",
              )}
            >
              <ComposerAccountAvatar account={account} size="md" />
              {selected && (
                <span
                  aria-hidden
                  className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background"
                >
                  <CheckIcon className="size-2.5" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
        {accounts.length > 1 && (
          <Button type="button" variant="outline" className="ml-auto" onClick={selectAll}>
            {allSelected ? <XIcon /> : <CheckCheckIcon />}
            {allSelected ? "Clear" : "Select all"}
          </Button>
        )}
      </div>
    </Field>
  );
}

/** The account of an existing post, which can't be changed. */
export function ComposerAccountCard({ account }: { account: Account }) {
  return (
    <div className="flex items-center gap-3">
      <ComposerAccountAvatar account={account} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm leading-tight font-medium">{account.display_name}</span>
        <span className="truncate text-xs text-muted-foreground">@{account.handler}</span>
      </div>
    </div>
  );
}

/** The key of the version that all accounts share. */
export const ALL_CHANNELS = "all";

/** What to tell the user about an account's version, most urgent first. */
export type ChannelState = "refused" | "long" | "setup" | "custom" | "ok";

/** Whether an account is ready, with the reason. */
export type ChannelCheck = {
  account: Account;
  state: ChannelState;
  detail: string;
  /** Whether this account publishes a Story. */
  story: boolean;
};

function networkName(social: string): string {
  return (
    PLATFORMS.find((platform) => {
      return platform.id === social;
    })?.name ?? social
  );
}

function rowClass(selected: boolean): string {
  return cn(
    "relative flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    "before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:rounded-full before:transition-colors",
    selected
      ? "bg-muted text-foreground before:bg-primary"
      : "text-muted-foreground before:bg-transparent hover:bg-muted/40 hover:text-foreground",
  );
}

const STATE_ICON: Record<ChannelState, { icon: typeof CheckIcon; className: string }> = {
  refused: { icon: AlertTriangleIcon, className: "text-destructive" },
  long: { icon: AlertTriangleIcon, className: "text-destructive" },
  setup: { icon: AlertTriangleIcon, className: "text-amber-500" },
  custom: { icon: PencilLineIcon, className: "text-primary" },
  ok: { icon: CircleCheckIcon, className: "text-emerald-500" },
};

/**
 * The preview of the open version, and the status of each selected account.
 *
 * Always visible for a new post, so the sheet keeps its size.
 */
export function ComposerPreviewColumn({
  checks,
  active,
  onChange,
  sharedContent,
  overrides,
  media,
  onSelectAll,
  details,
  showAccounts = true,
}: {
  checks: ChannelCheck[];
  /** The open version. "All accounts" previews the first one. */
  active: string;
  onChange: (key: string) => void;
  sharedContent: string;
  overrides: Record<string, string>;
  media: Media[];
  /** Offered while no account is selected. */
  onSelectAll?: () => void;
  /** The facts of an existing post, below its preview. */
  details?: ReactNode;
  /** Off for an existing post, which already shows its account. */
  showAccounts?: boolean;
}) {
  const shown =
    checks.find((check) => {
      return String(check.account.id) === active;
    }) ?? checks[0];

  const ready = checks.filter((check) => {
    return check.state === "ok" || check.state === "custom";
  }).length;

  return (
    <div className="flex flex-col gap-6 lg:w-[400px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:bg-muted/10 lg:p-6">
      {shown ? (
        <>
          <section className="flex flex-col gap-3">
            {shown.story ? (
              <StoryPreview account={shown.account} media={media} />
            ) : (
              <ComposerPreview
                account={shown.account}
                content={overrides[String(shown.account.id)] ?? sharedContent}
                media={media}
              />
            )}
          </section>

          {details}

          {showAccounts && (
            <section className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">Accounts</h3>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {ready} of {checks.length} ready
                </span>
              </div>
              <ul className="-mx-2 flex flex-col gap-1">
                {checks.length > 1 && (
                  <li>
                    <button
                      type="button"
                      aria-pressed={active === ALL_CHANNELS}
                      onClick={() => {
                        return onChange(ALL_CHANNELS);
                      }}
                      className={rowClass(active === ALL_CHANNELS)}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-background">
                        <LayersIcon className="size-3.5 text-muted-foreground" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm leading-tight font-medium">
                          All accounts
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {checks.every((check) => {
                            return check.story;
                          })
                            ? "The Story everyone uses"
                            : "The main post everyone uses"}
                        </span>
                      </span>
                    </button>
                  </li>
                )}
                {checks.map(({ account, state, detail }) => {
                  const id = String(account.id);
                  const { icon: Icon, className } = STATE_ICON[state];

                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-pressed={active === id}
                        aria-label={`Edit for ${account.display_name} (@${account.handler}): ${detail}`}
                        onClick={() => {
                          return onChange(id);
                        }}
                        className={rowClass(active === id)}
                      >
                        <ComposerAccountAvatar account={account} size="sm" />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm leading-tight font-medium">
                            {networkName(account.social)}
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              · @{account.handler}
                            </span>
                          </span>
                          <span className="truncate text-xs text-muted-foreground">{detail}</span>
                        </span>
                        <Icon className={cn("size-4 shrink-0", className)} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-4 text-center">
          <div
            aria-hidden
            className="flex w-full max-w-64 flex-col gap-3 rounded-xl border bg-background [mask-image:linear-gradient(to_bottom,black_40%,transparent)] p-4 opacity-60"
          >
            <div className="flex items-center gap-2.5">
              <span className="size-8 rounded-full bg-muted" />
              <span className="flex flex-1 flex-col gap-1.5">
                <span className="h-2 w-24 rounded-full bg-muted" />
                <span className="h-2 w-16 rounded-full bg-muted/70" />
              </span>
            </div>
            <span className="h-2 w-full rounded-full bg-muted" />
            <span className="h-2 w-4/5 rounded-full bg-muted" />
            <span className="h-20 w-full rounded-lg bg-muted/60" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">Pick who this goes to</p>
            <p className="max-w-64 text-xs text-muted-foreground">
              Choose accounts on the left and the post previews here as you write.
            </p>
          </div>
          {onSelectAll && (
            <Button type="button" variant="outline" size="sm" onClick={onSelectAll}>
              <CheckCheckIcon className="size-3.5" />
              Select all accounts
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
