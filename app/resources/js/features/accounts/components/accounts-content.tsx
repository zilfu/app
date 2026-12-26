import { Link, router, usePage } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import {
  AlertTriangleIcon,
  CircleAlertIcon,
  ExternalLinkIcon,
  LockIcon,
  MoreVerticalIcon,
  PauseIcon,
  RefreshCwIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AccountAvatar } from "@/components/account-avatar";
import { useDeleteAccount } from "@/shared/hooks/use-delete-account";
import { isAtAccountCapacity } from "@/shared/lib/quota";
import { cn } from "@/shared/lib/utils";
import { capabilityLabel } from "@/shared/platforms/capabilities";
import type { Account, Space } from "@/shared/types";
import { useConnectLinks } from "../use-cases/use-connect-links";
import { ClientLinkSection, type ConnectLinksState } from "./client-link-section";
import { ConnectAccountsEmpty, ConnectSocials } from "./connect-socials";
import { OAuthFlash } from "./oauth-flash";

export interface AccountsContentProps {
  space: Pick<Space, "id" | "name">;
  accounts: { data: Account[] };
  connect_links?: ConnectLinksState;
  /** The accounts that a client connected through a link, and holds the login of. */
  client_account_ids?: number[];
}

/** The accounts of a space: what is connected, and what needs attention. */
export function AccountsContent({
  space,
  accounts,
  connect_links,
  client_account_ids = [],
}: AccountsContentProps) {
  const { flash, quota } = usePage().props;
  const { remove } = useDeleteAccount(space.id);
  const links = useConnectLinks(space.id);

  const clientLink = connect_links && (
    <ClientLinkSection
      state={connect_links}
      pending={links.pending}
      onCreate={() => {
        return links.mint();
      }}
      onRevoke={links.revoke}
    />
  );

  // The card that waits for the server.
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const atCapacity = isAtAccountCapacity(quota);

  // A disconnected account keeps its slot, so reconnecting needs no upgrade.
  const hasDisconnected = accounts.data.some((account) => {
    return !!account.disconnected_at;
  });

  /**
   * Whether another account can be switched on.
   *
   * This counts the active accounts, because `accounts_used` includes the paused ones. It
   * only sees this space, so the server may still refuse.
   */
  const activeLimit = quota && !quota.is_gifted ? quota.max_connectable_accounts : null;

  const activeCount = accounts.data.filter((account) => {
    return account.is_active;
  }).length;

  const noSlotToActivateInto = activeLimit !== null && activeCount >= activeLimit;

  const toggleActive = (account: Account) => {
    setTogglingId(account.id);

    router.patch(
      `/spaces/${space.id}/accounts/${account.id}`,
      { is_active: !account.is_active },
      {
        preserveScroll: true,
        // The server may still refuse, because this page doesn't see the owner's other
        // spaces.
        onError: (errors) => {
          return toast.error(
            account.is_active ? "Couldn't pause that account" : "Couldn't resume that account",
            {
              description:
                Object.values(errors)[0] ??
                "Reload the page and try again — your plan may have changed since it was opened.",
            },
          );
        },
        onFinish: () => {
          return setTogglingId(null);
        },
      },
    );
  };

  return (
    <div className="flex w-full flex-col gap-6">
      {flash.oauth_error && <OAuthFlash message={flash.oauth_error} variant="error" />}

      {flash.error && <OAuthFlash message={flash.error} variant="error" />}

      {atCapacity && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
          <SparklesIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="flex-1">
            <p className="font-medium">
              You've hit the {quota?.plan_label} plan limit of {quota?.max_connectable_accounts}{" "}
              connected accounts.
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Upgrade your plan to connect more accounts.
              {hasDisconnected && " Reconnecting an account you already have is free."}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/settings/subscription">
              {quota?.subscribed ? "Upgrade plan" : "Choose plan"}
            </Link>
          </Button>
        </div>
      )}

      {accounts.data.length === 0 ? (
        <>
          <ConnectAccountsEmpty />
          {clientLink && <div className="rounded-xl border bg-card p-4">{clientLink}</div>}
        </>
      ) : (
        <>
          {/* Every card has two lines, so that the rows line up. */}
          <section className="grid gap-3 sm:grid-cols-2">
            {accounts.data.map((account) => {
              return (
                <AccountCard
                  key={account.id}
                  account={account}
                  onDelete={() => {
                    return remove(account);
                  }}
                  onToggleActive={() => {
                    return toggleActive(account);
                  }}
                  pending={togglingId === account.id}
                  activationBlocked={!account.is_active && noSlotToActivateInto}
                  clientHeld={client_account_ids.includes(account.id)}
                />
              );
            })}
          </section>

          <section className="flex flex-col gap-4">
            <div>
              <h3 className="font-semibold">Add an account</h3>
              <p className="text-sm text-muted-foreground">
                Connect one you can log in to, or ask a client to connect theirs.
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="p-4">
                <ConnectSocials />
              </div>
              {clientLink && <div className="border-t bg-muted/30 p-4">{clientLink}</div>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/**
 * The status of an account that needs attention.
 *
 * `lead` replaces the handle, and `detail` is the tooltip. Only the most important status
 * is shown: paused, then disconnected, then a missing permission.
 */
function statusFor(account: Account, clientHeld: boolean) {
  if (account.quota_parked_at) {
    return {
      icon: LockIcon,
      lead: "Paused — plan limit",
      detail:
        "Your plan covers fewer accounts than you have connected, so this one was paused. Upgrade, or pause another account to make room for it.",
      card: "border-primary/40 bg-linear-to-r from-primary/5 to-primary/5",
      text: "text-primary",
    };
  }

  if (!account.is_active) {
    return {
      icon: PauseIcon,
      lead: "Paused",
      // The user chose this, so it isn't "Unavailable".
      announce: "Paused: ",
      detail: "You switched this account off. It stays connected but publishes nothing.",
      card: "",
      text: "text-muted-foreground",
    };
  }

  if (account.disconnected_at) {
    return {
      icon: CircleAlertIcon,
      lead: "Reconnect required",
      detail: clientHeld
        ? "Publishing is paused until this account is reconnected. Your client holds this login, so send them your client link."
        : "Publishing is paused until this account is reconnected.",
      card: "border-destructive/40 bg-linear-to-r from-destructive/5 to-destructive/5",
      text: "text-destructive",
    };
  }

  const unavailable = account.unavailable_capabilities ?? [];

  if (unavailable.length === 0) {
    return null;
  }

  const named = unavailable.map(capabilityLabel).join(", ");

  return {
    icon: AlertTriangleIcon,
    lead: named,
    detail: `Unavailable on this connection: ${named}.`,
    card: "border-amber-500/40 bg-linear-to-r from-amber-500/5 to-amber-500/5",
    text: "text-amber-700 dark:text-amber-500",
  };
}

function AccountCard({
  account,
  onDelete,
  onToggleActive,
  pending,
  activationBlocked,
  clientHeld,
}: {
  account: Account;
  onDelete: () => void;
  onToggleActive: () => void;
  pending: boolean;
  activationBlocked: boolean;
  /** Whether a client connected it, and holds the login. */
  clientHeld: boolean;
}) {
  const status = statusFor(account, clientHeld);
  const StatusIcon = status?.icon;

  const blockedReason =
    "Your plan has no room for another active account. Pause one to make space.";

  const reconnectUrl = `/oauth/redirect?social=${account.social}&reconnect=${account.id}`;

  // Only the client can sign in again.
  const needsReconnect = account.is_active && status !== null && !clientHeld;

  return (
    <div
      title={status ? `${account.handler} — ${status.detail}` : undefined}
      className={cn("rounded-xl border bg-card p-3", status?.card)}
    >
      <div className="flex items-center gap-3">
        <AccountAvatar
          social={account.social}
          src={account.avatar}
          name={account.display_name}
          announceNetwork
        />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-medium">{account.display_name}</span>
            {clientHeld && (
              <span
                title="Your client connected this through a link and holds its login."
                className="shrink-0 rounded-full border border-input px-1.5 py-px text-2xs leading-4 font-medium text-muted-foreground"
              >
                Client
              </span>
            )}
          </p>
          {status && StatusIcon ? (
            <p className={cn("flex items-center gap-1 text-xs", status.text)}>
              <StatusIcon className="size-3.5 shrink-0" />
              <span className="sr-only">{status.announce ?? "Unavailable: "}</span>
              <span className="truncate">{status.lead}</span>
            </p>
          ) : (
            <p className="truncate text-xs text-muted-foreground">{account.handler}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {/* A disabled button gets no hover, so the wrapper has the tooltip. */}
          {!account.is_active && (
            <span className="flex" title={activationBlocked ? blockedReason : undefined}>
              <Button
                variant="outline"
                size="sm"
                onClick={onToggleActive}
                disabled={pending || activationBlocked}
                aria-label={`Resume ${account.display_name}${activationBlocked ? ` — ${blockedReason}` : ""}`}
              >
                Resume
              </Button>
            </span>
          )}
          {needsReconnect && (
            <Button variant="outline" size="sm" asChild>
              <a href={reconnectUrl} aria-label={`Reconnect ${account.display_name}`}>
                Reconnect
              </a>
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                aria-label={`Actions for ${account.display_name}`}
              >
                <MoreVerticalIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {account.is_active && (
                <DropdownMenuItem onClick={onToggleActive} disabled={pending}>
                  <PauseIcon />
                  Pause publishing
                </DropdownMenuItem>
              )}
              {!needsReconnect && (
                <DropdownMenuItem asChild>
                  <a href={reconnectUrl}>
                    <RefreshCwIcon />
                    Reconnect
                  </a>
                </DropdownMenuItem>
              )}
              {/* Some platforms don't give us a profile URL. */}
              {account.profile_url && (
                <DropdownMenuItem asChild>
                  <a href={account.profile_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLinkIcon />
                    View account
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2Icon />
                Delete account
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
