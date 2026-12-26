/**
 * How to add Zilfu to each assistant, in the words its own app uses.
 *
 * None of these carry a key: every client here signs in through the browser
 * when it is given nothing but the address. Each one was checked against that
 * client's own documentation, and the endpoint field is the part to watch:
 * `url` and `httpUrl` mean different things, and the wrong one fails silently.
 */
export type McpClient = {
  id: string;
  label: string;
  /** Where it runs, for telling two products of one company apart. */
  place: string;
  /** The names it connects under, which it picks itself: "Claude Code (zilfu)". */
  names: RegExp;
  steps: string[];
  /** What to run or paste, when there is more to it than the address. */
  snippet?: (url: string) => string;
};

export const MCP_CLIENTS: McpClient[] = [
  {
    id: "claude",
    label: "Claude",
    place: "Web, desktop and phone",
    names: /^claude(?! code)/i,
    steps: [
      "In Claude, open Settings → Connectors → Add custom connector.",
      "Paste the address above and add it.",
      "Click Connect, then approve on the Zilfu screen that opens.",
    ],
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    place: "Web",
    names: /chatgpt/i,
    steps: [
      "In ChatGPT on the web, open Plugins, click the plus, then Add custom MCP server. If you can't see it, your plan or workspace may not allow it.",
      "Name it Zilfu, paste the address and keep OAuth.",
      "Create it and install it, then approve on the Zilfu screen that opens.",
    ],
  },
  {
    id: "claude-code",
    label: "Claude Code",
    place: "Terminal",
    names: /claude code/i,
    steps: ["Run this in your terminal.", "Approve on the Zilfu screen that opens."],
    snippet: (url) => {
      return `claude mcp add --transport http zilfu ${url}\nclaude mcp login zilfu`;
    },
  },
  {
    id: "codex",
    label: "Codex",
    place: "Terminal",
    names: /codex/i,
    steps: ["Run this in your terminal.", "Approve on the Zilfu screen that opens."],
    snippet: (url) => {
      return `codex mcp add zilfu --url ${url}`;
    },
  },
  {
    id: "cursor",
    label: "Cursor",
    place: "Editor",
    names: /cursor/i,
    steps: [
      "Add this to ~/.cursor/mcp.json, or .cursor/mcp.json for one project.",
      "Sign in when Cursor asks, then approve on the Zilfu screen that opens.",
    ],
    snippet: (url) => {
      return json({ mcpServers: { zilfu: { url } } });
    },
  },
  {
    id: "vs-code",
    label: "VS Code",
    place: "Editor",
    names: /vs ?code|visual studio code/i,
    steps: [
      "Add this to .vscode/mcp.json.",
      "Start the server and allow the sign-in, then approve on the Zilfu screen that opens.",
    ],
    snippet: (url) => {
      return json({ servers: { zilfu: { type: "http", url } } });
    },
  },
  {
    id: "gemini-cli",
    label: "Gemini CLI",
    place: "Terminal",
    names: /gemini/i,
    steps: [
      "Run this in your terminal.",
      "Start gemini, type /mcp auth zilfu, then approve on the Zilfu screen that opens.",
    ],
    snippet: (url) => {
      return `gemini mcp add --transport http zilfu ${url}`;
    },
  },
];

/** Which of these a connected assistant is, if it is one we have steps for. */
export function clientForAssistant(name: string): McpClient | undefined {
  return MCP_CLIENTS.find((client) => {
    return client.names.test(name);
  });
}

function json(value: unknown): string {
  return JSON.stringify(value, null, 2);
}
