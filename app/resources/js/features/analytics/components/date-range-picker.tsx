import { router } from "@inertiajs/react";
import { DateRangePicker as DateRangeControl } from "@zilfu/design/date-range-picker";
import { ANALYTICS_RELOAD_PROPS, carriedSort } from "../domain/format";
import { todayIn } from "../domain/range";

interface Props {
  from: string;
  to: string;
  accountId: number | null;
  /** The space's timezone. */
  timezone: string;
}

/** Keeps the sort, but not the page number, which the new range may not have. */
function applyRange(from: string, to: string, accountId: number | null) {
  const params: Record<string, string> = {
    from,
    to,
    ...carriedSort(window.location.search),
  };

  if (accountId !== null) {
    params.account_id = String(accountId);
  }

  router.get("/analytics", params, {
    preserveState: true,
    preserveScroll: true,
    only: ANALYTICS_RELOAD_PROPS,
  });
}

export function DateRangePicker({ from, to, accountId, timezone }: Props) {
  return (
    <DateRangeControl
      from={from}
      to={to}
      timezone={timezone}
      maxDate={todayIn(timezone)}
      align="end"
      onChange={(range) => {
        return applyRange(range.from, range.to, accountId);
      }}
    />
  );
}
