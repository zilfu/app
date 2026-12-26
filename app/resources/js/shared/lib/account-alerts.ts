export type AccountAlertTone = "error" | "warning";

export interface AccountAlert {
  tone: AccountAlertTone;
  summary: string;
}

/** Get the accounts of "accountId:capability" items. */
function accountsInItems(items: string[]): string[] {
  return [
    ...new Set(
      items.map((item) => {
        return item.split(":")[0];
      }),
    ),
  ];
}

/**
 * Get the message about the space's accounts.
 *
 * Disconnected accounts come first, because reconnecting also restores missing
 * permissions.
 */
export function accountAlertFor(alerts: {
  disconnected: string[];
  degraded: string[];
}): AccountAlert | undefined {
  const { disconnected, degraded } = alerts;

  if (disconnected.length > 0) {
    const count = disconnected.length;
    const noun = count === 1 ? "account" : "accounts";

    return {
      tone: "error",
      summary: `${count} ${noun} ${count === 1 ? "needs" : "need"} to be reconnected`,
    };
  }

  if (degraded.length > 0) {
    // Count the accounts, because one can miss several capabilities.
    const count = accountsInItems(degraded).length;
    const noun = count === 1 ? "account" : "accounts";

    return {
      tone: "warning",
      summary: `${count} ${noun} ${count === 1 ? "is" : "are"} missing a permission`,
    };
  }

  return undefined;
}

/** Get the capabilities an account has lost. */
export function degradedCapabilitiesFor(
  alerts: { degraded: string[] },
  accountId: number,
): string[] {
  const prefix = `${accountId}:`;

  return alerts.degraded
    .filter((item) => {
      return item.startsWith(prefix);
    })
    .map((item) => {
      return item.slice(prefix.length);
    });
}
