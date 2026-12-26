import { router } from "@inertiajs/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { $fetch } from "@/shared/lib/api";

function refresh() {
  router.reload({ only: ["settings_panel"] });
}

/** Copy to the clipboard. Returns whether the browser allowed it. */
export async function copyLink(url: string): Promise<boolean> {
  // Missing on plain http.
  if (!navigator.clipboard?.writeText) {
    return false;
  }

  return navigator.clipboard.writeText(url).then(
    () => {
      return true;
    },
    () => {
      return false;
    },
  );
}

/** Create and revoke a space's connect link. */
export function useConnectLinks(spaceId: number) {
  const [pending, setPending] = useState(false);
  // A ref, because state updates too late for a double click. A second link would revoke
  // the first.
  const inFlight = useRef(false);

  const mint = async () => {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;
    setPending(true);

    try {
      await $fetch(`/spaces/${spaceId}/connect-links`, { method: "POST" });
      refresh();
    } catch {
      toast.error("Couldn't create a link", { description: "Reload the page and try again." });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  const revoke = async (id: number) => {
    setPending(true);

    try {
      await $fetch(`/spaces/${spaceId}/connect-links/${id}`, { method: "DELETE" });
      toast.success("Link revoked", { description: "It no longer works for anyone." });
      refresh();
    } catch {
      toast.error("Couldn't revoke the link");
    } finally {
      setPending(false);
    }
  };

  return { pending, mint, revoke };
}
