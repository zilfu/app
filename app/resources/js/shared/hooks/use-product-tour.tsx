import { router, usePage } from "@inertiajs/react";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type ProductTourResult = {
  completed: boolean;
  /** The step it was closed on, starting at 1. */
  step: number;
  steps: number;
};

type ProductTourState = {
  running: boolean;
  start: () => void;
  /** Null when no step was shown, so the tour still has to run. */
  finish: (result: ProductTourResult | null) => void;
};

/** The app's layout is the only one with a tour. */
const inert: ProductTourState = {
  running: false,
  start: () => {},
  finish: () => {},
};

const ProductTourContext = createContext<ProductTourState>(inert);

/**
 * Starts and ends the product tour.
 *
 * It runs by itself once. Only that run is recorded.
 */
export function ProductTourProvider({ children }: { children: ReactNode }) {
  const { product_tour: owed, impersonating } = usePage().props;
  const [closed, setClosed] = useState(false);
  const [replaying, setReplaying] = useState(false);

  // An administrator must not use up the user's tour.
  const firstRun = owed && !impersonating && !closed;
  const running = firstRun || replaying;

  const start = useCallback(() => {
    setReplaying(true);
  }, []);

  const finish = useCallback(
    (result: ProductTourResult | null) => {
      setReplaying(false);
      setClosed(true);

      if (firstRun && result !== null) {
        router.post("/tour/seen", result, { preserveScroll: true, preserveState: true });
      }
    },
    [firstRun],
  );

  const value = useMemo(() => {
    return { running, start, finish };
  }, [running, start, finish]);

  return <ProductTourContext.Provider value={value}>{children}</ProductTourContext.Provider>;
}

export function useProductTour(): ProductTourState {
  return useContext(ProductTourContext);
}
