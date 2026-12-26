import { telemetry } from "./telemetry";

/** Record a product event. */
export function capture(name: string, properties?: Record<string, unknown>): void {
  telemetry.capture(name, properties);
}
