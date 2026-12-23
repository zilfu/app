import type { Telemetry } from "@zilfu/telemetry";

/**
 * Reports a sign-up to Meta, now or once the visitor allows marketing. The id is the one the
 * server sends to the Conversions API (RecordSignup), so Meta counts both as one sign-up.
 */
export function createRegistrationTracker(telemetry: Pick<Telemetry, "captureMeta" | "subscribe">) {
  let pending: string | null = null;

  function flush(): void {
    if (!pending) {
      return;
    }

    const eventId = pending;

    // Capturing can notify subscribers, which calls flush again: don't send twice.
    pending = null;

    if (!telemetry.captureMeta("CompleteRegistration", {}, eventId)) {
      pending = eventId;
    }
  }

  telemetry.subscribe(flush);

  return (eventId: string): void => {
    pending = eventId;
    flush();
  };
}
