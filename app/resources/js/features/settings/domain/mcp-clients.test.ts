import { expect, it } from "vitest";
import { MCP_CLIENTS } from "./mcp-clients";

const URL = "https://zilfu.app/mcp/social-media";

function snippet(id: string): string {
  return MCP_CLIENTS.find((client) => {
    return client.id === id;
  })!.snippet!(URL);
}

it("carries the endpoint and no credential in every snippet", () => {
  for (const client of MCP_CLIENTS) {
    if (!client.snippet) {
      continue;
    }

    expect(client.snippet(URL), client.label).toContain(URL);
    expect(client.snippet(URL), client.label).not.toMatch(/authorization|bearer|header/i);
  }
});

/**
 * Each client names the endpoint differently and a wrong key fails silently at
 * startup, so the field names are pinned here against their own docs.
 */
it("uses the config shape each editor actually reads", () => {
  expect(JSON.parse(snippet("cursor"))).toEqual({ mcpServers: { zilfu: { url: URL } } });
  expect(JSON.parse(snippet("vs-code"))).toEqual({
    servers: { zilfu: { type: "http", url: URL } },
  });
});

it("signs in right after adding the server to claude code", () => {
  expect(snippet("claude-code").split("\n")).toEqual([
    `claude mcp add --transport http zilfu ${URL}`,
    "claude mcp login zilfu",
  ]);
});
