/**
 * How a post can be created, in the order the backoffice lists them.
 *
 * The server decides which ones exist, so a source it doesn't send isn't shown.
 */
export const postSources = [
  { value: "web", label: "Manual", color: "#155dfc" },
  { value: "assistant", label: "Assistant", color: "#f47230" },
  { value: "mcp", label: "MCP", color: "#00b894" },
  { value: "api", label: "API", color: "#f2a600" },
  { value: "cli", label: "CLI", color: "#ee7fac" },
  { value: "csv", label: "CSV", color: "#008a17" },
  // Posts from before the source was recorded.
  { value: "unknown", label: "Not recorded", color: "#9ca3af" },
];

export function postSource(value: string | null) {
  const source = value ?? "unknown";

  return (
    postSources.find((candidate) => {
      return candidate.value === source;
    }) ?? { value: source, label: source, color: "var(--muted-foreground)" }
  );
}
