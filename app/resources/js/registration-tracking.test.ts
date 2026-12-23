import { expect, it, vi } from "vitest";
import { createRegistrationTracker } from "./registration-tracking";

function fakeTelemetry(captureMeta: () => boolean) {
  const listeners: (() => void)[] = [];

  return {
    captureMeta: vi.fn(captureMeta),
    subscribe: (listener: () => void) => {
      listeners.push(listener);

      return () => {};
    },
    notify: () => {
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

it("waits for marketing consent, then reports the sign-up once", () => {
  let granted = false;

  const telemetry = fakeTelemetry(() => {
    return granted;
  });

  const captureRegistration = createRegistrationTracker(telemetry);

  captureRegistration("signup-42");
  expect(telemetry.captureMeta).toHaveBeenLastCalledWith("CompleteRegistration", {}, "signup-42");

  granted = true;
  telemetry.notify();
  telemetry.notify();
  expect(telemetry.captureMeta).toHaveBeenCalledTimes(2);
});

it("does not report twice when capturing notifies subscribers", () => {
  const telemetry = fakeTelemetry(() => {
    telemetry.notify();

    return true;
  });

  createRegistrationTracker(telemetry)("signup-42");

  expect(telemetry.captureMeta).toHaveBeenCalledOnce();
});
