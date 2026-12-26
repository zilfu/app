import { ZilfuApiError } from "./errors";
import { createClient, createConfig } from "./generated/client";
import { client as generatedClient } from "./generated/client.gen";
import { ZilfuApi } from "./generated/sdk.gen";

/** The API's address from the contract. */
export const DEFAULT_API_BASE_URL = generatedClient.getConfig().baseUrl!;

export type ZilfuToken = string | (() => string | Promise<string>);
export type ZilfuFetch = typeof globalThis.fetch;

export interface CreateZilfuClientOptions {
  /** The address of the API. Defaults to the one the SDK was built with. */
  baseUrl?: string;
  /** The API token, or a function that returns it. */
  token: ZilfuToken;
  /** A custom `fetch`, such as `undici.fetch`. */
  fetch?: ZilfuFetch;
  /** The headers to add to every request. */
  headers?: Record<string, string>;
}

export type ZilfuClient = ZilfuApi;

export function createZilfuClient(opts: CreateZilfuClientOptions): ZilfuClient {
  const client = createClient(
    createConfig({
      baseUrl: opts.baseUrl ?? DEFAULT_API_BASE_URL,
      fetch: opts.fetch,
      headers: { accept: "application/json", ...opts.headers },
      auth: opts.token,
      throwOnError: true,
    }),
  );

  client.interceptors.error.use((error, response) => {
    return new ZilfuApiError({
      status: response?.status ?? 0,
      statusText: response?.statusText,
      url: response?.url,
      body: error,
    });
  });

  return new ZilfuApi({ client });
}
