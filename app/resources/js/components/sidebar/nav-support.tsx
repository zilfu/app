import { NavItem, NavListItem } from "@zilfu/design/nav";
import { useSidebar } from "@zilfu/design/sidebar";
import { LifeBuoyIcon } from "lucide-react";
import { isSupportChatEnabled, openSupportChat } from "@/support";

/**
 * The way in to the support chat, replacing Crisp's floating launcher.
 *
 * The bubble had no free corner to sit in (see support.ts), so the entry point
 * moved to where people already look for the things that aren't pages: pinned
 * in the footer, reachable from everywhere, in the way of nothing.
 *
 * A plain row, matched to the roadmap link below it: both are ways to reach us
 * rather than places to go, and neither has to shout — they only have to be
 * findable at the moment someone goes looking. A row, not a menu: the pair
 * shares one NavList in the footer so the gap between them is the nav's
 * own, not the wider one the footer puts between its separate blocks.
 */
export function NavSupport() {
  const { isMobile, setOpenMobile } = useSidebar();

  if (!isSupportChatEnabled()) {
    return null;
  }

  return (
    <NavListItem>
      <NavItem asChild>
        <button
          type="button"
          onClick={() => {
            // The chatbox renders above everything; on mobile the sidebar is a
            // sheet that would otherwise stay open behind it.
            if (isMobile) {
              setOpenMobile(false);
            }

            void openSupportChat();
          }}
        >
          <LifeBuoyIcon />
          <span>Help &amp; Support</span>
        </button>
      </NavItem>
    </NavListItem>
  );
}
