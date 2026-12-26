import type { Telemetry } from "@zilfu/telemetry";

/**
 * Report a sign-up to Meta, now or once the visitor allows marketing.
 *
 * The server sends the same id, so Meta counts the two as one.
 */
export function createRegistrationTracker(telemetry: Pick<Telemetry, "captureMeta" | "subscribe">) {
  let pending: string | null = null;

  function flush(): void {
    if (!pending) {
      return;
    }

    const eventId = pending;

    // Capturing can call flush() again, so clear this first.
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
