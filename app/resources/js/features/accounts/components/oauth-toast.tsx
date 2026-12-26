import { usePage } from "@inertiajs/react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

/**
 * Announces a new connection on whatever page the user returned to.
 *
 * Failures are shown on the accounts page instead, because they need an action.
 */
export function OAuthToast() {
  const { flash } = usePage().props;
  const message = flash.oauth_success;
  // Inertia keeps the props when only a filter changes, so don't announce it again.
  const announced = useRef<string | null>(null);

  useEffect(() => {
    if (!message) {
      announced.current = null;

      return;
    }

    const { title, description } =
      typeof message === "string" ? { title: message, description: null } : message;

    if (announced.current === title) {
      return;
    }

    announced.current = title;
    toast.success(title, { description: description ?? undefined });
  }, [message]);

  return null;
}
