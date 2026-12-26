import { spawn } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { hostname } from "node:os";

const TIMEOUT_MS = 5 * 60 * 1000;

function base64url(buffer: Buffer): string {
  return buffer.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Create a PKCE verifier with its challenge. */
function createPkce(): { verifier: string; challenge: string } {
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());

  return { verifier, challenge };
}

/** Get the app's address from the API's, by removing `/api`. */
export function webOrigin(baseUrl: string): string {
  const url = new URL(baseUrl);

  url.pathname = url.pathname.replace(/\/api\/?$/, "/");

  return url.toString().replace(/\/$/, "");
}

/** Open a URL in the browser. Never throws. */
function openBrowser(url: string): void {
  const [command, args] =
    process.platform === "darwin"
      ? (["open", [url]] as const)
      : process.platform === "win32"
        ? (["cmd", ["/c", "start", "", url]] as const)
        : (["xdg-open", [url]] as const);

  try {
    const child = spawn(command, args, { stdio: "ignore", detached: true });

    child.on("error", () => {});
    child.unref();
  } catch {
    // The URL is printed as well.
  }
}

const DONE_PAGE =
  "<!doctype html><meta charset=utf-8><title>Zilfu CLI</title>" +
  '<body style="font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0">' +
  "<p>Authorization complete. You can close this tab and return to your terminal.</p>";

/**
 * Sign in through the browser, and get an API token.
 *
 * A local server receives a one-time code, which is exchanged for the token.
 */
export function loginViaBrowser(baseUrl: string): Promise<string> {
  const origin = webOrigin(baseUrl);
  const { verifier, challenge } = createPkce();
  const state = randomBytes(16).toString("hex");

  return new Promise<string>((resolve, reject) => {
    const server = createServer((req: IncomingMessage, res: ServerResponse) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");

      if (url.pathname !== "/callback") {
        res.writeHead(204).end();

        return;
      }

      res.writeHead(200, { "content-type": "text/html" }).end(DONE_PAGE);

      const error = url.searchParams.get("error");

      if (error) {
        settle(reject, new Error(`Authorization was denied (${error}).`));

        return;
      }

      if (url.searchParams.get("state") !== state) {
        settle(reject, new Error("State mismatch — aborting for safety."));

        return;
      }

      const code = url.searchParams.get("code");

      if (!code) {
        settle(reject, new Error("No authorization code received."));

        return;
      }

      exchange(origin, code, verifier).then(
        (token) => {
          return settle(resolve, token);
        },
        (err) => {
          return settle(reject, err);
        },
      );
    });

    const timer = setTimeout(() => {
      settle(reject, new Error("Timed out waiting for browser authorization."));
    }, TIMEOUT_MS);

    function settle<T>(fn: (value: T) => void, value: T): void {
      clearTimeout(timer);
      server.close();
      fn(value);
    }

    server.on("error", (err) => {
      return settle(reject, err);
    });

    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      const redirectUri = `http://127.0.0.1:${port}/callback`;

      const authorizeUrl = `${origin}/cli/authorize?${new URLSearchParams({
        redirect_uri: redirectUri,
        state,
        code_challenge: challenge,
        name: `zilfu-cli (${hostname()})`,
      }).toString()}`;

      process.stdout.write(
        `Opening your browser to authorize access:\n  ${authorizeUrl}\n\n` +
          "Waiting for authorization…\n",
      );
      openBrowser(authorizeUrl);
    });
  });
}

async function exchange(origin: string, code: string, verifier: string): Promise<string> {
  const res = await fetch(`${origin}/cli/token`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ code, code_verifier: verifier }),
  });

  if (!res.ok) {
    throw new Error(`Token exchange failed (HTTP ${res.status}).`);
  }

  const body = (await res.json()) as { token?: string };

  if (!body.token) {
    throw new Error("Token exchange returned no token.");
  }

  return body.token;
}
