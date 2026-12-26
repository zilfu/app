import { useEffect, useRef, useState } from "react";
import type { BioPage, BioPageSettings, BioThemeOption } from "../types";
import { useUpdateBioPage } from "./use-update-bio-page";
import type { BioPageUpdate } from "./use-update-bio-page";

const SAVE_DELAY = 500;

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface BioDraft {
  title: string;
  description: string;
  theme: string;
  settings: BioPageSettings;
}

/**
 * The texts and the look of the bio page, which save on their own.
 *
 * The draft never follows the server's copy, which would undo what is being typed. Render
 * the editor with the page's id as its key.
 */
export function useBioDraft(bioPage: BioPage) {
  const { update } = useUpdateBioPage();

  const [draft, setDraft] = useState<BioDraft>({
    title: bioPage.title ?? "",
    description: bioPage.description ?? "",
    theme: bioPage.theme,
    settings: bioPage.settings,
  });

  const [status, setStatus] = useState<SaveStatus>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const unsaved = useRef<BioPageUpdate>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isSaving = useRef(false);
  const isWaiting = useRef(false);

  /** Save now. One save runs at a time, so that an older one never lands last. */
  const save = () => {
    clearTimeout(timer.current);

    if (Object.keys(unsaved.current).length === 0) {
      return;
    }

    if (isSaving.current) {
      isWaiting.current = true;

      return;
    }

    let data = unsaved.current;

    unsaved.current = {};

    // The server ignores the settings that come with a theme, so they go after it.
    if (data.theme && data.settings) {
      const { settings, ...rest } = data;

      data = rest;
      unsaved.current = { settings };
      isWaiting.current = true;
    }

    isSaving.current = true;
    setStatus("saving");

    let isSaved = false;

    update(data, {
      onSuccess: () => {
        isSaved = true;
        setErrors({});
        setStatus("saved");
      },
      onError: setErrors,
      onFinish: () => {
        isSaving.current = false;

        // Also without a connection, which is not an `onError`. The next change tries again.
        if (!isSaved) {
          unsaved.current = { ...data, ...unsaved.current };
          isWaiting.current = false;
          setStatus("error");
        }

        if (isWaiting.current) {
          isWaiting.current = false;
          save();
        }
      },
    });
  };

  const queue = (data: BioPageUpdate) => {
    unsaved.current = { ...unsaved.current, ...data };
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_DELAY);
  };

  const saveRef = useRef(save);

  saveRef.current = save;

  useEffect(() => {
    return () => {
      return saveRef.current();
    };
  }, []);

  const setText = (key: "title" | "description", value: string) => {
    setDraft((current) => {
      return { ...current, [key]: value };
    });
    queue({ [key]: value });
  };

  const setSettings = (settings: BioPageSettings) => {
    setDraft((current) => {
      return { ...current, settings };
    });
    queue({ settings });
  };

  const setTheme = (theme: BioThemeOption) => {
    setDraft((current) => {
      return { ...current, theme: theme.value, settings: theme.settings };
    });

    // The theme replaces them.
    delete unsaved.current.settings;
    queue({ theme: theme.value });
    save();
  };

  return { draft, errors, status, save, setText, setSettings, setTheme };
}
