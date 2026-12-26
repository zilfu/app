import { Link, usePage } from "@inertiajs/react";
import { Badge } from "@zilfu/design/badge";
import { NavItem, NavListItem } from "@zilfu/design/nav";
import { BotIcon } from "lucide-react";
import { AssistantLogo } from "@/components/assistant-logo";

const MAX_LOGOS = 3;

/** A shortcut to the AI agents settings, with the logos of the connected assistants. */
export function NavAiAgents() {
  const { url, props } = usePage();
  const assistants = props.connected_assistants;

  return (
    <NavListItem>
      <NavItem asChild active={url.split("?")[0] === "/settings/ai-agents"}>
        <Link
          href="/settings/ai-agents"
          data-tour="nav-ai-agents"
          aria-label={
            assistants.length > 0
              ? `AI agents — connected to ${assistants.join(", ")}`
              : "AI agents — none connected"
          }
        >
          <BotIcon />
          <span>AI agents</span>
          {assistants.length === 0 ? (
            <Badge variant="secondary" className="ml-auto">
              Connect
            </Badge>
          ) : (
            <span className="ml-auto flex -space-x-1.5">
              {assistants.slice(0, MAX_LOGOS).map((name) => {
                return (
                  <span
                    key={name}
                    className="flex size-5.5 items-center justify-center rounded-full border bg-card"
                  >
                    <AssistantLogo name={name} className="size-3" />
                  </span>
                );
              })}
            </span>
          )}
        </Link>
      </NavItem>
    </NavListItem>
  );
}
