import { NavItem, NavListItem } from "@zilfu/design/nav";
import { LightbulbIcon } from "lucide-react";
import { FEEDBACK_URL } from "@/shared/lib/feedback";

/**
 * Standing invitation to the public roadmap.
 *
 * It sits in the footer rather than the nav because it is not a place in the
 * app: pinned under the pages, it stays reachable from every one of them
 * without taking a turn in the list people navigate by.
 *
 * A plain row, matched to the support link above it. The two are the same kind
 * of thing — ways to reach us rather than places to go — so they carry the same
 * weight; the tinted surface this row used to wear made a pair read as two
 * unrelated items, and spent the sidebar's only colour on the quieter of them.
 * A row, not a list: it shares the support link's NavList in the footer, so
 * the two sit a nav gap apart rather than a footer one.
 */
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
