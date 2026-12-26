import { NavItem, NavListItem } from "@zilfu/design/nav";
import { LightbulbIcon } from "lucide-react";
import { FEEDBACK_URL } from "@/shared/lib/feedback";

/** A link to the public roadmap. */
export function NavFeedback() {
  return (
    <NavListItem>
      <NavItem asChild>
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
          <LightbulbIcon />
          <span>Feedback &amp; Roadmap</span>
        </a>
      </NavItem>
    </NavListItem>
  );
}
