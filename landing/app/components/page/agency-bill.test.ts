import { describe, expect, it } from "vitest";
import { agencyBill } from "~/components/page/agency-bill";

describe("agencyBill", () => {
  it("picks the smallest plan that holds every account", () => {
    const bill = agencyBill({ clients: 12, perClient: 5 });

    expect(bill.accounts).toBe(60);
    expect(bill.plan.name).toBe("Business");
    expect(bill.perClient).toBeCloseTo(6.58, 2);
  });

  it("does not price more accounts than the largest plan holds", () => {
    expect(agencyBill({ clients: 20, perClient: 15 }).fits).toBe(true);
    expect(agencyBill({ clients: 21, perClient: 15 }).fits).toBe(false);
  });
});
