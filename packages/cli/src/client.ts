import { createZilfuClient, type ZilfuClient } from "@zilfu/sdk";
import { readConfig } from "./config";

/** Thrown when a command needs a token and there is none. */
export class MissingTokenError extends Error {
  constructor() {
    super(
      "No API token found.\n" +
        "Run `zilfu login`, set ZILFU_TOKEN, or pass --token <token>.\n" +
        "Copy your API key from Settings → REST API.",
    );
    this.name = "MissingTokenError";
  }
}

export interface GlobalFlags {
  token?: string;
  baseUrl?: string;
}

export interface ResolveOptions {
  /** False for commands that work without a token, such as `health`. */
  requireToken?: boolean;
}

/** Get the token from the flag, the environment or the stored config, in that order. */
export function resolveToken(flags: GlobalFlags): string | undefined {
  return flags.token ?? process.env.ZILFU_TOKEN ?? readConfig().token;
}

/**
 * Get the API's address from the flag, the environment or the stored config, in that
 * order.
 */
export function resolveBaseUrl(flags: GlobalFlags): string | undefined {
  return flags.baseUrl ?? process.env.ZILFU_BASE_URL ?? readConfig().baseUrl;
}

export function resolveClient(flags: GlobalFlags, opts: ResolveOptions = {}): ZilfuClient {
  const token = resolveToken(flags);

  if (!token && opts.requireToken !== false) {
    throw new MissingTokenError();
  }

  return createZilfuClient({
    token: token ?? "",
    baseUrl: resolveBaseUrl(flags),
    headers: { "X-Zilfu-Client": "cli" },
  });
}
