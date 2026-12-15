import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseServiceAccount, signedAssertion, toSearchRows } from "./search-console.ts";

describe("signedAssertion", () => {
  it("signs a read-only Search Console grant with the service account key", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

    const account = {
      client_email: "seo@example.iam.gserviceaccount.com",
      private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    };

    const [header, claims, signature] = signedAssertion(account, 1_700_000_000_000).split(".");

    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({
      iss: "seo@example.iam.gserviceaccount.com",
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_700_000_000,
      exp: 1_700_003_600,
    });
    expect(
      createVerify("RSA-SHA256")
        .update(`${header}.${claims}`)
        .verify(publicKey, signature, "base64url"),
    ).toBe(true);
  });
});

describe("parseServiceAccount", () => {
  it("rejects a key file without credentials", () => {
    expect(() => {
      return parseServiceAccount('{"type":"service_account"}');
    }).toThrow("client_email and private_key");
  });
});

describe("toSearchRows", () => {
  it("names the query and page dimensions", () => {
    expect(
      toSearchRows([
        {
          keys: ["threads scheduler", "https://example.com/"],
          clicks: 1,
          impressions: 9,
          position: 7.5,
        },
      ]),
    ).toEqual([
      {
        query: "threads scheduler",
        page: "https://example.com/",
        clicks: 1,
        impressions: 9,
        position: 7.5,
      },
    ]);
  });

  it("treats a site with no data as no rows", () => {
    expect(toSearchRows(undefined)).toEqual([]);
  });
});
