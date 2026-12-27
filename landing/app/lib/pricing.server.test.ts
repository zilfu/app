import { afterEach, beforeEach, expect, it, vi } from "vitest";

const plan = (key: string, cents: number, accounts: number) => {
  return {
    key,
    label: key,
    account_limit: accounts,
    monthly_price_cents: cents,
    monthly_post_limit: null,
    team_member_limit: null,
    trial_available: key === "pro",
  };
};

const pro = plan("pro", 1900, 10);
const growth = plan("growth", 3900, 30);
const business = plan("business", 7900, 100);
const scale = plan("scale", 17900, 300);

async function keysFrom(plans: unknown[]) {
  vi.mocked(fetch).mockResolvedValue(Response.json({ currency: "USD", trial_days: 7, plans }));

  const { getPricing } = await import("./pricing.server");
  const pricing = await getPricing();

  return pricing.plans.map(({ key }) => {
    return key;
  });
}

// The module caches the prices, so every test loads it again.
beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("lists every plan the app sells", async () => {
  await expect(keysFrom([pro, growth, business, scale])).resolves.toEqual([
    "pro",
    "growth",
    "business",
    "scale",
  ]);
});

it("works with an app that does not sell the newest plan yet", async () => {
  await expect(keysFrom([pro, business, scale])).resolves.toEqual(["pro", "business", "scale"]);
});

it("leaves out a plan it does not know", async () => {
  await expect(keysFrom([pro, plan("mega", 99900, 5000)])).resolves.toEqual(["pro"]);
});

it.each([
  ["no plans", []],
  ["a plan listed twice", [pro, pro]],
  ["a plan without a price", [{ ...pro, monthly_price_cents: null }]],
])("answers 503 for %s", async (_, plans) => {
  await expect(keysFrom(plans)).rejects.toMatchObject({ status: 503 });
});
