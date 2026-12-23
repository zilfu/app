export interface ConsentState {
  analytics: boolean;
  /** Missing when no Meta pixel is configured, because nobody was asked. */
  marketing?: boolean;
}

export interface StoredConsent extends ConsentState {
  v: number;
  ts: number;
}

export type ConsentCategory = keyof ConsentState;
export type EventProperties = Record<string, unknown>;

export interface TelemetryUser {
  id: string;
  email?: string;
  name?: string;
}

export interface TelemetryConfig {
  surface: "app" | "landing";
  cookieDomain?: string;
  posthog?: {
    key?: string;
    apiHost: string;
    uiHost: string;
  };
  /** Public id. Without it, marketing consent is not asked for. */
  metaPixelId?: string;
  disabled?: boolean;
  user?: TelemetryUser | null;
}

export interface ConsentSnapshot {
  ready: boolean;
  consent: ConsentState | null;
  settingsOpen: boolean;
}
