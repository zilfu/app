import { createSign } from "node:crypto";
import type { SearchRow } from "./opportunities.ts";

export type ServiceAccount = { client_email: string; private_key: string };

const scope = "https://www.googleapis.com/auth/webmasters.readonly";
const tokenUrl = "https://oauth2.googleapis.com/token";

export function parseServiceAccount(json: string): ServiceAccount {
  const account = JSON.parse(json) as Partial<ServiceAccount>;

  if (typeof account.client_email !== "string" || typeof account.private_key !== "string") {
    throw new Error("The Search Console key needs client_email and private_key.");
  }

  return { client_email: account.client_email, private_key: account.private_key };
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

// Google's service account flow is a JWT signed with the account's own key, so node:crypto
// covers it without pulling in the Google client libraries.
export function signedAssertion(account: ServiceAccount, now = Date.now()): string {
  const issuedAt = Math.floor(now / 1000);

  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email,
    scope,
    aud: tokenUrl,
    iat: issuedAt,
    exp: issuedAt + 3600,
  })}`;

  const signature = createSign("RSA-SHA256")
    .update(unsigned)
    .sign(account.private_key, "base64url");

  return `${unsigned}.${signature}`;
}

async function accessToken(account: ServiceAccount): Promise<string> {
  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: signedAssertion(account),
    }),
  });

  if (!response.ok) {
    throw new Error(`Google sign-in failed: ${response.status} ${await response.text()}`);
  }

  return ((await response.json()) as { access_token: string }).access_token;
}

export type SearchApiRow = {
  keys: [string, string];
  clicks: number;
  impressions: number;
  position: number;
};

export function toSearchRows(rows: SearchApiRow[] | undefined): SearchRow[] {
  return (rows ?? []).map((row) => {
    return {
      query: row.keys[0],
      page: row.keys[1],
      clicks: row.clicks,
      impressions: row.impressions,
      position: row.position,
    };
  });
}

export async function fetchSearchRows(options: {
  account: ServiceAccount;
  siteUrl: string;
  startDate: string;
  endDate: string;
}): Promise<SearchRow[]> {
  const token = await accessToken(options.account);
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(options.siteUrl)}/searchAnalytics/query`;

  const response = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      startDate: options.startDate,
      endDate: options.endDate,
      dimensions: ["query", "page"],
      rowLimit: 25000,
    }),
  });

  if (!response.ok) {
    throw new Error(`Search Console query failed: ${response.status} ${await response.text()}`);
  }

  return toSearchRows(((await response.json()) as { rows?: SearchApiRow[] }).rows);
}
