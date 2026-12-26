import { NavItem, NavListItem } from "@zilfu/design/nav";
import { useSidebar } from "@zilfu/design/sidebar";
import { LifeBuoyIcon } from "lucide-react";
import { isSupportChatEnabled, openSupportChat } from "@/support";

/** Opens the support chat. */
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
            // The sidebar would stay open behind the chat.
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
