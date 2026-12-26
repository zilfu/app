import { expect, it } from "vitest";
import { greeting } from "./greeting";

function at(hour: number): Date {
  return new Date(2026, 11, 26, hour, 30);
}

it.each([
  [2, "Good evening, Maya"],
  [5, "Good morning, Maya"],
  [11, "Good morning, Maya"],
  [12, "Good afternoon, Maya"],
  [18, "Good evening, Maya"],
])("greets by first name for the time of day, at %i:30", (hour, expected) => {
  expect(greeting("Maya Rossi", at(hour), false)).toBe(expected);
});

it("welcomes someone who has just signed up, whatever the time", () => {
  expect(greeting("Maya Rossi", at(9), true)).toBe("Welcome, Maya");
});

it("leaves the name out when there is none", () => {
  expect(greeting(" ", at(9), false)).toBe("Good morning");
});
