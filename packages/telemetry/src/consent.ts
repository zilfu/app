import manifest from "../consent.json";
import { expireCookie } from "./cookies";
import type { ConsentState, StoredConsent } from "./types";

export const consentManifest = manifest;

function parse(value: string): StoredConsent | null {
  try {
    const data: unknown = JSON.parse(decodeURIComponent(value));

    if (
      typeof data !== "object" ||
      data === null ||
      !("v" in data) ||
      data.v !== manifest.version ||
      !("analytics" in data) ||
      typeof data.analytics !== "boolean" ||
      ("marketing" in data && typeof data.marketing !== "boolean") ||
      !("ts" in data) ||
      typeof data.ts !== "number" ||
      !Number.isFinite(data.ts) ||
      data.ts + manifest.maxAgeSeconds * 1000 <= Date.now()
    ) {
      return null;
    }

    return {
      v: data.v,
      analytics: data.analytics,
      marketing: "marketing" in data ? data.marketing === true : undefined,
      ts: data.ts,
    };
  } catch {
    return null;
  }
}

/**
 * Get the stored choice. There can be two cookies with this name, one for the host and
 * one for the domain.
 */
export function readStoredConsent(): StoredConsent | null {
  const entries = document.cookie.split(";").map((entry) => {
    return entry.trim();
  });

  const values = entries.filter((entry) => {
    return entry.startsWith(`${manifest.cookieName}=`);
  });

  const choices = values.map((entry) => {
    return parse(entry.slice(manifest.cookieName.length + 1));
  });

  // An invalid or older cookie must not restore a permission.
  if (
    choices.length === 0 ||
    choices.some((choice) => {
      return choice === null;
    })
  ) {
    return null;
  }

  return choices.reduce<StoredConsent | null>((latest, choice) => {
    if (latest && choice && latest.ts === choice.ts) {
      return {
        v: latest.v,
        ts: latest.ts,
        analytics: latest.analytics && choice.analytics,
        marketing: latest.marketing && choice.marketing,
      };
    }

    return choice && (!latest || choice.ts > latest.ts) ? choice : latest;
  }, null);
}

export function writeStoredConsent(
  consent: ConsentState,
  cookieDomain?: string,
  timestamp = Date.now(),
): void {
  const payload = JSON.stringify({
    v: manifest.version,
    analytics: consent.analytics,
    marketing: consent.marketing,
    ts: timestamp,
  });

  const domain = cookieDomain ? `; Domain=${cookieDomain}` : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const expires = new Date(timestamp + manifest.maxAgeSeconds * 1000).toUTCString();

  // Remove the host's cookie before setting the domain's.
  if (cookieDomain) {
    expireCookie(manifest.cookieName);
    if (window.location.hostname !== cookieDomain) {
      expireCookie(manifest.cookieName, window.location.hostname);
    }
  }

  document.cookie = `${manifest.cookieName}=${encodeURIComponent(payload)}; Path=/; Expires=${expires}; SameSite=Lax${domain}${secure}`;
}
