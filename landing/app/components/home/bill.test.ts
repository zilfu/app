import { describe, expect, it } from "vitest";
import { monthlyBills } from "~/components/home/bill";

describe("monthlyBills", () => {
  it("counts people on hootsuite, channels on buffer and neither on zilfu", () => {
    expect(monthlyBills({ people: 5, accounts: 10, approvals: false })).toEqual({
      hootsuite: 495,
      buffer: 100,
      zilfu: 19,
    });
  });

  it("moves both to their dearer plan when posts need approval", () => {
    expect(monthlyBills({ people: 1, accounts: 4, approvals: true })).toEqual({
      hootsuite: 399,
      buffer: 40,
      zilfu: 19,
    });
  });

  it("does not hide that buffer costs less for one person with a few channels", () => {
    const bills = monthlyBills({ people: 1, accounts: 3, approvals: false });

    expect(bills.buffer).toBeLessThan(bills.zilfu);
  });
});
