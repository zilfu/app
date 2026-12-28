import { cn } from "@zilfu/design/utils";
import { useState } from "react";
import { TrialButton } from "~/components/ui/button";
import { Dial } from "~/components/ui/dial";
import { money, planFor } from "~/data/plans";

// Per month, at the yearly rate. Checked in December 2026 on hootsuite.com/plans and
// buffer.com/pricing. Buffer charges less above ten channels, so the sum stops there.
const HOOTSUITE_STANDARD = 99;
const HOOTSUITE_ADVANCED = 399;
const BUFFER_ESSENTIALS = 5;
const BUFFER_TEAM = 10;

/** What a month costs with each tool, for the people and the accounts of the reader. */
export function monthlyBills({
  people,
  accounts,
  approvals,
}: {
  people: number;
  accounts: number;
  approvals: boolean;
}) {
  const team = approvals || people > 1;

  return {
    hootsuite: people * (approvals ? HOOTSUITE_ADVANCED : HOOTSUITE_STANDARD),
    buffer: accounts * (team ? BUFFER_TEAM : BUFFER_ESSENTIALS),
    zilfu: planFor(accounts).price,
  };
}

export function Bill() {
  const [people, setPeople] = useState(5);
  const [accounts, setAccounts] = useState(10);
  const [approvals, setApprovals] = useState(false);
  const bills = monthlyBills({ people, accounts, approvals });
  const most = Math.max(bills.hootsuite, bills.buffer, bills.zilfu);
  const dearest = bills.hootsuite;
  const cheaperElsewhere = bills.buffer < bills.zilfu;

  const rows = [
    {
      name: "Hootsuite",
      detail: approvals ? "Advanced, per person" : "Standard, per person",
      price: bills.hootsuite,
    },
    {
      name: "Buffer",
      detail: approvals || people > 1 ? "Team, per channel" : "Essentials, per channel",
      price: bills.buffer,
    },
    { name: "Zilfu", detail: "Pro, everybody in", price: bills.zilfu },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 rounded-3xl bg-mist p-3 sm:rounded-4xl lg:grid-cols-[23rem_1fr]">
      <div className="flex flex-col gap-7 rounded-2xl bg-white p-6 shadow-float sm:rounded-3xl sm:p-8">
        <p className="text-2xl heading">Put your numbers in.</p>
        <Dial
          label="People who post or approve"
          value={people}
          min={1}
          max={12}
          onChange={setPeople}
        />
        <Dial label="Social accounts" value={accounts} min={1} max={10} onChange={setAccounts} />
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-medium tight">
          Posts need a yes first
          <input
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={approvals}
            onChange={(event) => {
              setApprovals(event.target.checked);
            }}
          />
          <span
            className="relative h-8 w-14 shrink-0 rounded-full bg-[#c4d3e4] transition-colors peer-checked:bg-azure peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-azure after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:shadow-float after:transition-transform peer-checked:after:translate-x-6"
            aria-hidden
          />
        </label>
      </div>
      <div className="flex flex-col justify-between gap-8 p-4 sm:p-7">
        <ul className="grid gap-5">
          {rows.map((row) => {
            const ours = row.name === "Zilfu";

            return (
              <li key={row.name}>
                <div className="flex items-baseline justify-between gap-4">
                  <p>
                    <span className="text-lg font-semibold tight">{row.name}</span>{" "}
                    <span className="text-slate max-sm:block">{row.detail}</span>
                  </p>
                  <p
                    className={cn(
                      "text-2xl font-semibold tracking-tight tabular-nums",
                      ours && "text-azure",
                    )}
                  >
                    {money(row.price)}
                    <span className="text-base font-medium text-slate"> / mo</span>
                  </p>
                </div>
                <div className="mt-2 h-4 rounded-full bg-white" aria-hidden>
                  <div
                    className={cn(
                      "h-full min-w-4 rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                      ours ? "bg-azure" : "bg-[#b3bfcd]",
                    )}
                    style={{ width: `${(row.price / most) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-air/60 pt-6">
          <div aria-live="polite">
            {cheaperElsewhere ? (
              <>
                <p className="text-3xl heading sm:text-4xl">Buffer is cheaper for you.</p>
                <p className="mt-2 max-w-md text-slate">
                  Take it. Come back when a teammate or a fourth account shows up on the bill.
                </p>
              </>
            ) : (
              <>
                <p className="text-3xl heading sm:text-5xl">
                  {money((dearest - bills.zilfu) * 12)}
                  <span className="text-haze"> a year back</span>
                </p>
                <p className="mt-2 text-slate">
                  against Hootsuite
                  {bills.buffer > bills.zilfu &&
                    `, or ${money((bills.buffer - bills.zilfu) * 12)} against Buffer`}
                  .
                </p>
              </>
            )}
          </div>
          <TrialButton size="lg" />
        </div>
      </div>
    </div>
  );
}
