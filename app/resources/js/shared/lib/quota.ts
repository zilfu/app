import type { Quota } from "@/shared/types";

/** Determine if the limit is reached. Null means that there is none. */
export function hasReachedLimit(used: number, limit: number | null): boolean {
  return limit !== null && used >= limit;
}

/** Get how full a meter is, from 0 to 100. Without a limit, it stays empty. */
export function quotaFillPercent(used: number, limit: number | null): number {
  if (limit === null) {
    return 0;
  }

  return Math.min(100, Math.round((used / Math.max(limit, 1)) * 100));
}

/** Determine if the space can't connect more accounts. */
export function isAtAccountCapacity(quota: Quota | null): boolean {
  return (
    quota !== null &&
    !quota.is_gifted &&
    hasReachedLimit(quota.accounts_used, quota.max_connectable_accounts)
  );
}
