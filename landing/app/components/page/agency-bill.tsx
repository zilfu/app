import { useState } from "react";
import { TrialButton } from "~/components/ui/button";
import { Dial } from "~/components/ui/dial";
import { money, planFor, plans } from "~/data/plans";

const largest = plans[plans.length - 1];

/** The plan that holds every client, and what it comes to for each of them. */
export function agencyBill({ clients, perClient }: { clients: number; perClient: number }) {
  const accounts = clients * perClient;
  const plan = planFor(accounts);

  return {
    accounts,
    plan,
    fits: accounts <= largest.limit,
    perClient: plan.price / clients,
  };
}

export function AgencyBill() {
  const [clients, setClients] = useState(12);
  const [perClient, setPerClient] = useState(5);
  const [people, setPeople] = useState(8);
  const bill = agencyBill({ clients, perClient });

  return (
    <div className="grid grid-cols-1 gap-3 rounded-3xl bg-mist p-3 sm:rounded-4xl lg:grid-cols-[25rem_1fr]">
      <div className="flex flex-col gap-7 rounded-2xl bg-white p-6 shadow-float sm:rounded-3xl sm:p-8">
        <Dial label="Clients" value={clients} min={1} max={40} onChange={setClients} />
        <Dial
          label="Accounts for each client"
          value={perClient}
          min={1}
          max={15}
          onChange={setPerClient}
        />
        <Dial
          label="Teammates and client reviewers"
          value={people}
          min={1}
          max={60}
          onChange={setPeople}
        />
      </div>
      <div className="flex flex-col justify-between gap-10 p-4 sm:p-8" aria-live="polite">
        <ul className="grid gap-3.5 text-lg">
          {[
            [`${clients} client workspaces`, "$0"],
            [`${people} teammates and reviewers`, "$0"],
            ["Approvals, reports and analytics", "$0"],
            [`${bill.accounts} connected accounts`, bill.fits ? money(bill.plan.price) : "Ask us"],
          ].map(([item, cost]) => {
            return (
              <li
                key={cost + item.replace(/\d+/g, "")}
                className="flex items-baseline justify-between gap-6 border-b border-deep/12 pb-3.5"
              >
                <span>{item}</span>
                <span className="font-semibold tabular-nums">{cost}</span>
              </li>
            );
          })}
        </ul>
        {bill.fits ? (
          <div className="flex flex-wrap items-end justify-between gap-6">
            <p>
              <span className="block text-6xl display tabular-nums sm:text-7xl">
                {money(bill.plan.price)}
              </span>
              <span className="mt-2 block text-lg text-slate">
                a month on {bill.plan.name}. That's ${bill.perClient.toFixed(2)} a client.
              </span>
            </p>
            <TrialButton size="lg" />
          </div>
        ) : (
          <div>
            <p className="text-3xl heading sm:text-4xl">More than {largest.limit} accounts?</p>
            <p className="mt-2 text-lg text-slate">
              <a
                href="mailto:info@zilfu.app"
                className="font-medium text-azure underline-offset-4 hover:underline"
              >
                Email us
              </a>{" "}
              and we'll set you up.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
