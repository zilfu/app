import { usePage } from "@inertiajs/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { PlanKey } from "@/shared/types";

type PlanPickerState = {
  open: boolean;
  /** The plan to preselect, if any. */
  plan: PlanKey | null;
  show: (plan?: PlanKey) => void;
  hide: () => void;
};

/** The app's layout is the only one with a plan picker. */
const inert: PlanPickerState = {
  open: false,
  plan: null,
  show: () => {},
  hide: () => {},
};

const PlanPickerContext = createContext<PlanPickerState>(inert);

const PLAN_KEYS: ReadonlySet<string> = new Set(["pro", "growth", "business", "scale"]);

function planFromUrl(url: string): PlanKey | null {
  const requested = new URL(url, "http://local").searchParams.get("upgrade");

  return requested !== null && PLAN_KEYS.has(requested) ? (requested as PlanKey) : null;
}

/**
 * Opens and closes the plan picker.
 *
 * A link with `?upgrade=<plan>` opens it as well.
 */
export function PlanPickerProvider({ children }: { children: ReactNode }) {
  const { url } = usePage();

  const [state, setState] = useState<{ open: boolean; plan: PlanKey | null }>(() => {
    const plan = planFromUrl(url);

    return { open: plan !== null, plan };
  });

  useEffect(() => {
    const plan = planFromUrl(url);

    if (plan !== null) {
      setState({ open: true, plan });
    }
  }, [url]);

  const show = useCallback((plan?: PlanKey) => {
    setState({ open: true, plan: plan ?? null });
  }, []);

  const hide = useCallback(() => {
    setState((current) => {
      return { ...current, open: false };
    });
  }, []);

  const value = useMemo(() => {
    return { ...state, show, hide };
  }, [state, show, hide]);

  return <PlanPickerContext.Provider value={value}>{children}</PlanPickerContext.Provider>;
}

export function usePlanPicker(): PlanPickerState {
  return useContext(PlanPickerContext);
}
