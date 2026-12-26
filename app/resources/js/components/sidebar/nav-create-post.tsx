import { Button } from "@zilfu/design/button";
import { useSidebar } from "@zilfu/design/sidebar";
import { SquarePenIcon } from "lucide-react";
import { useEffect } from "react";
import { useCreatePostDialog } from "@/shared/hooks/use-create-post-dialog";
import { usePermissions } from "@/shared/hooks/use-permissions";

/** Determine if the user is typing in a field. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** The button that creates a post, also on the `C` key. */
export function NavCreatePost() {
  const { setOpenMobile } = useSidebar();
  const { canCreate } = usePermissions();
  const [, setOpen] = useCreatePostDialog();

  const open = () => {
    setOpenMobile(false);
    setOpen(true);
  };

  useEffect(() => {
    if (!canCreate) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== "c" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.repeat ||
        isTyping(event.target) ||
        // An open dialog gets the keys, except for the tour, which asks to press C.
        document.querySelector('[role="dialog"]:not([data-tour-card]), [role="menu"]')
      ) {
        return;
      }

      event.preventDefault();
      open();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      return window.removeEventListener("keydown", onKeyDown);
    };
  });

  if (!canCreate) {
    return null;
  }

  return (
    <div className="px-2 pb-2">
      <Button
        size="lg"
        className="w-full cursor-pointer justify-start"
        aria-keyshortcuts="C"
        data-tour="new-post"
        onClick={open}
      >
        <SquarePenIcon className="size-3.5" strokeWidth={2} />
        New post
        <kbd
          aria-hidden="true"
          className="ml-auto rounded border border-primary-foreground/25 px-1.5 font-sans text-2xs leading-4 font-medium text-primary-foreground/80"
        >
          C
        </kbd>
      </Button>
    </div>
  );
}
