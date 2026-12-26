import { usePage } from "@inertiajs/react";
import { type AccountAlert, accountAlertFor } from "@/shared/lib/account-alerts";
import { usePermissions } from "./use-permissions";

/** The problem with the space's accounts, for users who can fix it. */
export function useAccountAlert(): AccountAlert | undefined {
  const { account_alerts } = usePage().props;
  const { canManageAccounts } = usePermissions();

  return canManageAccounts ? accountAlertFor(account_alerts) : undefined;
}
