// The plans as the pages quote them in running text and in the savings sums. The pricing page
// reads the live prices from the app instead. Mirrors Plan::accountLimit() and
// Plan::monthlyPriceCents() in app/.
export const plans = [
  { key: "pro", name: "Pro", limit: 10, price: 19 },
  { key: "growth", name: "Growth", limit: 30, price: 39 },
  { key: "business", name: "Business", limit: 100, price: 79 },
  { key: "scale", name: "Scale", limit: 300, price: 179 },
] as const;

export type Plan = (typeof plans)[number];

/** The cheapest plan that holds the accounts, or the largest one when none does. */
export function planFor(accounts: number): Plan {
  return (
    plans.find((plan) => {
      return accounts <= plan.limit;
    }) ?? plans[plans.length - 1]
  );
}

export function money(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}
