import { router, usePage } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Popover, PopoverAnchor, PopoverContent } from "@zilfu/design/popover";
import { useSidebar } from "@zilfu/design/sidebar";
import { XIcon } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { useProductTour } from "@/shared/hooks/use-product-tour";
import {
  clearTourProgress,
  loadTourProgress,
  saveTourProgress,
} from "@/shared/lib/product-tour-progress";
import { TOUR_STEPS } from "../tour-steps";
import type { TourStep } from "../tour-steps";

const MOBILE_BREAKPOINT = 768;

type Point = { x: number; y: number };

type Cursor = Point & { duration: number; visible: boolean };

/** The content of the card, kept while it fades out. */
type Card = { element: HTMLElement; step: TourStep; index: number };

// Different curves for the two axes make the cursor move in an arc.
const EASE_X = "cubic-bezier(0.65, 0, 0.35, 1)";
const EASE_Y = "cubic-bezier(0.33, 1, 0.68, 1)";

/** A short delay, so the page is ready. */
const START_DELAY = 400;

/**
 * The tour waits while one of these is open: a dialog, a sheet, or a page that is in the
 * middle of something.
 */
const HOLD_SELECTOR = [
  '[role="dialog"][data-state="open"]:not([data-slot="popover-content"])',
  '[role="alertdialog"][data-state="open"]',
  "[data-tour-hold]",
].join(", ");

function findTourElement(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
}

/** Get the point on the target where the cursor stops. */
function restingPoint(element: HTMLElement, side: TourStep["side"]): Point {
  const rect = element.getBoundingClientRect();

  return side === "bottom"
    ? { x: rect.left + rect.width / 2, y: rect.bottom - 6 }
    : { x: rect.right - 8, y: rect.top + rect.height / 2 };
}

/** Get the duration of a move, longer for a longer distance. */
function travelTime(from: Point, to: Point): number {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);

  return Math.round(Math.min(900, Math.max(450, 350 + distance * 0.6)));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
}

/** Wait for an element, or get null when it never appears. */
function waitForElement(id: string, timeout = 4000): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const found = findTourElement(id);

    if (found) {
      resolve(found);

      return;
    }

    const observer = new MutationObserver(() => {
      const element = findTourElement(id);

      if (element) {
        done(element);
      }
    });

    const timer = setTimeout(() => {
      done(null);
    }, timeout);

    function done(element: HTMLElement | null) {
      observer.disconnect();
      clearTimeout(timer);
      resolve(element);
    }

    observer.observe(document.body, { childList: true, subtree: true });
  });
}

/** Wait until the visit to the path has finished, even when it failed. */
function visitFinished(path: string, timeout = 10_000): Promise<void> {
  return new Promise((resolve) => {
    const off = router.on("finish", (event) => {
      if (event.detail.visit.url.pathname === path) {
        done();
      }
    });

    const timer = setTimeout(done, timeout);

    function done() {
      clearTimeout(timer);
      off();
      resolve();
    }
  });
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Determine if this is a phone. `useIsMobile` only knows after its first effect, which is
 * too late.
 */
function isPhoneWidth(): boolean {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

/** Determine if something is open that the tour waits for. */
function useHeld(active: boolean): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!active) {
      return;
    }

    const check = () => {
      setOpen(document.querySelector(HOLD_SELECTOR) !== null);
    };

    check();

    const observer = new MutationObserver(check);

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-state"],
    });

    return () => {
      observer.disconnect();
    };
  }, [active]);

  return active && open;
}

/**
 * The product tour: a cursor moves through the app, and a card explains each part.
 *
 * The app stays usable. The tour waits while a dialog is open or the target is gone, and
 * opening a step's own target completes that step. It doesn't run on phones.
 */
export function ProductTour() {
  const { running, finish } = useProductTour();
  const { auth, trial_offer, plan_picker } = usePage().props;
  const userId = auth.user?.id ?? 0;
  const { isMobile, open: sidebarOpen, setOpen: setSidebarOpen } = useSidebar();

  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [showCard, setShowCard] = useState(false);
  // Whether the target of the card is gone.
  const [lost, setLost] = useState(false);

  const cursorRef = useRef<Cursor | null>(null);
  const runRef = useRef(0);
  const pressRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const actedRef = useRef(false);
  // Whether the last click was on the target.
  const pressedRef = useRef(false);
  // Whether any step was shown. Otherwise there is nothing to record.
  const shownRef = useRef(false);
  const closingRef = useRef(false);
  // Whether to collapse the sidebar again at the end.
  const collapsedRef = useRef(false);
  const titleId = useId();

  const held = useHeld(steps !== null);

  // Wait for the billing dialogs.
  const blocked = isMobile || !!trial_offer || plan_picker?.required === true;

  const moveCursor = useCallback((next: Cursor) => {
    cursorRef.current = next;
    setCursor(next);
  }, []);

  const glideTo = useCallback(
    async (to: Point) => {
      const reduceMotion = prefersReducedMotion();

      // The first time, fade in near the target.
      if (cursorRef.current === null) {
        moveCursor({ x: to.x + 120, y: to.y + 90, duration: 0, visible: false });
        await nextFrame();
      }

      const from = cursorRef.current ?? to;
      const duration = reduceMotion ? 0 : travelTime(from, to);

      moveCursor({ ...to, duration, visible: true });
      await sleep(duration);
    },
    [moveCursor],
  );

  const press = useCallback(() => {
    if (prefersReducedMotion()) {
      return;
    }

    pressRef.current?.animate?.(
      [{ transform: "scale(1)" }, { transform: "scale(0.8)" }, { transform: "scale(1)" }],
      { duration: 240, easing: "ease-out" },
    );
    rippleRef.current?.animate?.(
      [
        { opacity: 0.45, transform: "scale(0.3)" },
        { opacity: 0, transform: "scale(1.6)" },
      ],
      { duration: 480, easing: "ease-out" },
    );
  }, []);

  const close = useCallback(
    (completed: boolean) => {
      // A double click must not record it twice.
      if (steps === null || closingRef.current) {
        return;
      }

      closingRef.current = true;
      runRef.current++;
      actedRef.current = false;
      clearTourProgress();
      setShowCard(false);

      if (cursorRef.current) {
        moveCursor({ ...cursorRef.current, duration: 0, visible: false });
      }

      if (collapsedRef.current) {
        setSidebarOpen(false);
      }

      // Record it before the user's next click, which could cancel the request.
      finish(shownRef.current ? { completed, step: index + 1, steps: steps.length } : null);

      // Wait until the card has faded out.
      setTimeout(() => {
        cursorRef.current = null;
        closingRef.current = false;
        shownRef.current = false;
        collapsedRef.current = false;
        setCursor(null);
        setCard(null);
        setSteps(null);
        setIndex(0);
        setLost(false);
      }, 220);
    },
    [finish, index, moveCursor, setSidebarOpen, steps],
  );

  const next = useCallback(() => {
    if (steps !== null && index < steps.length - 1) {
      setIndex(index + 1);
    } else {
      close(true);
    }
  }, [close, index, steps]);

  // Get the steps for this user from the elements that are on the page.
  useEffect(() => {
    if (!running || blocked || isPhoneWidth() || steps !== null) {
      return;
    }

    if (!sidebarOpen) {
      collapsedRef.current = true;
      setSidebarOpen(true);
    }

    const available = TOUR_STEPS.filter((step) => {
      return findTourElement(step.via ?? step.target) !== null;
    });

    if (available.length > 0) {
      const saved = loadTourProgress(userId);

      const at = saved
        ? available.findIndex((step) => {
            return step.target === saved.step;
          })
        : -1;

      actedRef.current = at >= 0 && saved !== null && saved.acted;
      setSteps(available);
      setIndex(Math.max(at, 0));
    }
  }, [blocked, running, setSidebarOpen, sidebarOpen, steps, userId]);

  // Remember whether the click was on the target, for when a dialog opens.
  useEffect(() => {
    if (!showCard || card === null) {
      return;
    }

    pressedRef.current = false;

    const onPointerDown = (event: Event) => {
      pressedRef.current = card.element.contains(event.target as Node);

      // A link may leave the app, so count the step as done.
      if (pressedRef.current && card.element instanceof HTMLAnchorElement) {
        saveTourProgress({ user: userId, step: card.step.target, acted: true });
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        onPointerDown(event);
      }
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [card, showCard, userId]);

  // A dialog opened from the target completes the step.
  //
  // This must stay above the effect that hides the card.
  useEffect(() => {
    if (held && showCard && card !== null && pressedRef.current) {
      actedRef.current = true;
      saveTourProgress({ user: userId, step: card.step.target, acted: true });
    }
  }, [card, held, showCard, userId]);

  // Without its target, the card would point at nothing.
  useEffect(() => {
    if (!showCard || card === null) {
      return;
    }

    const observer = new MutationObserver(() => {
      if (!card.element.isConnected) {
        setLost(true);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, [card, showCard]);

  // Continue once the target is back.
  useEffect(() => {
    if (!lost || steps === null) {
      return;
    }

    const target = steps[index].target;

    const check = () => {
      if (findTourElement(target) !== null) {
        setLost(false);
      }
    };

    const observer = new MutationObserver(check);

    observer.observe(document.body, { childList: true, subtree: true });
    check();

    return () => {
      observer.disconnect();
    };
  }, [index, lost, steps]);

  // Hide the card, move the cursor, and open the card on the next target.
  useEffect(() => {
    if (steps === null || closingRef.current) {
      return;
    }

    if (held || lost || isMobile) {
      setShowCard(false);

      if (cursorRef.current) {
        moveCursor({ ...cursorRef.current, duration: 0, visible: false });
        cursorRef.current = null;
      }

      return;
    }

    if (actedRef.current) {
      actedRef.current = false;
      next();

      return;
    }

    const step = steps[index];
    const run = ++runRef.current;

    const live = () => {
      return runRef.current === run;
    };

    setShowCard(false);

    void (async () => {
      if (cursorRef.current === null) {
        await sleep(START_DELAY);

        if (!live()) {
          return;
        }
      }

      const link = step.via ? findTourElement(step.via) : null;
      const path = link instanceof HTMLAnchorElement ? new URL(link.href).pathname : null;

      if (link !== null && path !== null && path !== window.location.pathname) {
        await glideTo(restingPoint(link, "right"));

        if (!live()) {
          return;
        }

        press();
        await sleep(160);

        const visited = visitFinished(path);

        link.click();
        await visited;

        if (!live()) {
          return;
        }
      }

      const target = await waitForElement(step.target);

      if (!live()) {
        return;
      }

      if (target === null) {
        // Skip the step when its target never appears.
        next();

        return;
      }

      target.scrollIntoView({ block: "nearest" });
      await glideTo(restingPoint(target, step.side));

      if (!live()) {
        return;
      }

      saveTourProgress({ user: userId, step: step.target, acted: false });
      shownRef.current = true;
      setCard({ element: target, step, index });
      setShowCard(true);
    })();

    return () => {
      runRef.current++;
    };
  }, [steps, index, held, lost, isMobile, next, glideTo, moveCursor, press, userId]);

  // Follow the target when the window is resized or scrolled. Capturing also catches
  // nested scroll areas.
  useEffect(() => {
    if (!showCard || card === null) {
      return;
    }

    let frame = 0;

    const onMove = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        moveCursor({ ...restingPoint(card.element, card.step.side), duration: 0, visible: true });
      });
    };

    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [card, moveCursor, showCard]);

  if (steps === null && cursor === null) {
    return null;
  }

  const isLast = card !== null && steps !== null && card.index === steps.length - 1;
  // Ignore clicks while the card fades out, so a double click can't skip a step.
  const current = card !== null && card.index === index && showCard;

  return (
    <>
      {cursor &&
        createPortal(
          <GhostCursor cursor={cursor} pressRef={pressRef} rippleRef={rippleRef} />,
          document.body,
        )}
      {card && steps && (
        <Popover open={showCard}>
          <PopoverAnchor virtualRef={{ current: card.element }} />
          <PopoverContent
            ref={contentRef}
            side={card.step.side}
            align={card.step.align ?? "center"}
            sideOffset={card.step.side === "bottom" ? 30 : 22}
            collisionPadding={16}
            hideWhenDetached
            aria-labelledby={titleId}
            data-tour-card
            className="w-80 gap-0 p-0"
            onOpenAutoFocus={(event) => {
              event.preventDefault();

              // Don't take the focus from a field.
              const active = document.activeElement;

              if (active === null || active === document.body) {
                nextRef.current?.focus({ preventScroll: true });
              }
            }}
            onEscapeKeyDown={(event) => {
              // Radix hears Escape everywhere, so only react when the focus is in the
              // card.
              if (contentRef.current?.contains(event.target as Node)) {
                close(false);
              }
            }}
          >
            <div className="flex items-start gap-3 p-4 pb-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <h2 id={titleId} className="text-sm font-medium">
                  {card.step.title}
                </h2>
                <p className="text-sm text-muted-foreground">{card.step.body}</p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close tour"
                className="-mt-0.5 -mr-1.5 text-muted-foreground"
                onClick={() => {
                  close(false);
                }}
              >
                <XIcon />
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5">
              <span className="text-xs text-muted-foreground tabular-nums">
                {card.index + 1} of {steps.length}
              </span>
              <Button
                ref={nextRef}
                size="sm"
                onClick={() => {
                  if (current) {
                    next();
                  }
                }}
              >
                {isLast ? "Done" : "Next"}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

function GhostCursor({
  cursor,
  pressRef,
  rippleRef,
}: {
  cursor: Cursor;
  pressRef: RefObject<HTMLDivElement | null>;
  rippleRef: RefObject<HTMLSpanElement | null>;
}) {
  return (
    <div
      aria-hidden
      data-testid="tour-cursor"
      className="pointer-events-none fixed top-0 left-0 z-60"
      style={{
        opacity: cursor.visible ? 1 : 0,
        transform: `translateX(${cursor.x}px)`,
        transition: `transform ${cursor.duration}ms ${EASE_X}, opacity 200ms ease-out`,
      }}
    >
      <div
        style={{
          transform: `translateY(${cursor.y}px)`,
          transition: `transform ${cursor.duration}ms ${EASE_Y}`,
        }}
      >
        <div ref={pressRef} className="relative origin-top-left">
          <span
            ref={rippleRef}
            className="absolute -top-4 -left-4 size-8 rounded-full bg-primary opacity-0"
          />
          <svg
            width="22"
            height="24"
            viewBox="0 0 22 24"
            className="relative -translate-x-0.5 -translate-y-0.5 drop-shadow-md"
          >
            <path
              d="M2 2 L2 19.5 L6.6 15.1 L9.8 22.2 L13 20.8 L9.9 13.8 L16.4 13.8 Z"
              className="fill-primary stroke-white"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
