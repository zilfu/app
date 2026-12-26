import { router, usePage } from "@inertiajs/react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@zilfu/design/command";
import { ClipboardCopyIcon, CompassIcon, EraserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { clearTourProgress } from "@/shared/lib/product-tour-progress";

/** The developer menu (⌘K), which only exists in local development. */
export function DevCommandMenu() {
  const [open, setOpen] = useState(false);
  const { props } = usePage();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Something else may use the same shortcut, such as an editor.
      if (
        event.key.toLowerCase() !== "k" ||
        !(event.metaKey || event.ctrlKey) ||
        event.defaultPrevented
      ) {
        return;
      }

      event.preventDefault();
      setOpen((current) => {
        return !current;
      });
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const run = (action: () => void) => {
    return () => {
      setOpen(false);
      action();
    };
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Dev tools"
      description="Local development shortcuts"
    >
      <Command>
        <CommandInput placeholder="Run a dev action…" />
        <CommandList>
          <CommandEmpty>No matching action.</CommandEmpty>
          <CommandGroup heading="Dev">
            <CommandItem
              onSelect={run(() => {
                clearTourProgress();
                // The tour only restarts on a new page load.
                router.post(
                  "/dev/product-tour/reset",
                  {},
                  {
                    onSuccess: () => {
                      window.location.reload();
                    },
                  },
                );
              })}
            >
              <CompassIcon />
              Reset product tour
            </CommandItem>
            <CommandItem
              onSelect={run(() => {
                localStorage.clear();
                sessionStorage.clear();
                window.location.reload();
              })}
            >
              <EraserIcon />
              Clear browser storage
            </CommandItem>
            <CommandItem
              onSelect={run(() => {
                void navigator.clipboard.writeText(JSON.stringify(props, null, 2)).then(() => {
                  toast.success("Page props copied");
                });
              })}
            >
              <ClipboardCopyIcon />
              Copy page props
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
