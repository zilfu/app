import { router } from "@inertiajs/react";
import { useState } from "react";
import { toast } from "sonner";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import { $fetch } from "@/shared/lib/api";
import type { ApiKey } from "../types";

/** The answer of `/api-tokens/reveal` and `/api-tokens/rotate`. */
type KeyPayload = ApiKey & { value: string };

/** Shown where a key belongs when there is none. */
const PLACEHOLDER = "<your-api-key>";

/**
 * The user's API key, which is hidden until it is needed and then kept.
 *
 * It isn't one of the page's props, so it never ends up in the HTML. `initial` is null
 * without a key, and reading it creates one.
 */
export function useApiKey(initial: ApiKey | null) {
  const { confirm } = useConfirmation();
  const [key, setKey] = useState(initial);
  const [value, setValue] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);

  /** Get the key, and load it the first time. */
  const resolve = async (): Promise<string> => {
    if (value) {
      return value;
    }

    setBusy(true);
    try {
      const payload = await $fetch<KeyPayload>("/api-tokens/reveal", { method: "POST" });

      setValue(payload.value);
      /** The user may not have had a key before. */
      setKey({
        id: payload.id,
        masked: payload.masked,
        created_at: payload.created_at,
        last_used_at: payload.last_used_at,
      });

      return payload.value;
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    if (revealed) {
      setRevealed(false);

      return;
    }

    try {
      await resolve();
      setRevealed(true);
    } catch {
      toast.error("Could not read your API key. Reload and try again.");
    }
  };

  /**
   * Loading the key first can be too slow for the browser to allow the copy.
   *
   * The key is revealed as well, so that it can be selected by hand.
   */
  const copy = async (
    build: (key: string) => string = (plainKey) => {
      return plainKey;
    },
  ) => {
    try {
      const plain = await resolve();

      setRevealed(true);
      await navigator.clipboard.writeText(build(plain));

      return true;
    } catch {
      toast.error("Could not copy. The key is shown above — copy it by hand.");

      return false;
    }
  };

  const rotate = async () => {
    const ok = await confirm({
      message: "Rotate your API key?",
      description:
        "Every agent, script, and CLI login using the current key stops working immediately. Tokens you created separately are unaffected.",
      confirmLabel: "Rotate key",
      destructive: true,
    });

    if (!ok) {
      return;
    }

    setBusy(true);
    try {
      const payload = await $fetch<KeyPayload>("/api-tokens/rotate", { method: "POST" });

      setKey({
        id: payload.id,
        masked: payload.masked,
        created_at: payload.created_at,
        last_used_at: payload.last_used_at,
      });
      setValue(payload.value);
      setRevealed(true);
      /** The other keys haven't changed. */
      router.reload({ only: ["apiKey", "settings_panel"] });
      toast.success("New API key. Copy it into anything that was using the old one.");
    } catch {
      toast.error("Could not rotate your API key. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return {
    display: (revealed && value ? value : key?.masked) ?? PLACEHOLDER,
    key,
    revealed,
    busy,
    toggle,
    copy,
    rotate,
  };
}

export type ApiKeyState = ReturnType<typeof useApiKey>;
