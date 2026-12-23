import { useCallback, useEffect, useRef, useState } from "react";

/** How close to the end still counts as being there, in pixels. */
const NEAR = 48;

/**
 * Keeps a scrolling conversation on its newest line as it grows, until the
 * person scrolls up to read: from then on it stays where they put it, until they
 * come back down or ask for the latest.
 */
export function useFollowLatest(content: unknown) {
  const scroller = useRef<HTMLDivElement>(null);
  const lastTop = useRef(0);
  const [following, setFollowing] = useState(true);

  const toLatest = useCallback(() => {
    setFollowing(true);

    if (scroller.current) {
      scroller.current.scrollTop = scroller.current.scrollHeight;
    }
  }, []);

  const onScroll = useCallback(() => {
    const element = scroller.current;

    if (!element) {
      return;
    }

    const left = element.scrollHeight - element.clientHeight - element.scrollTop;
    const movedUp = element.scrollTop < lastTop.current;

    lastTop.current = element.scrollTop;

    // A shorter page also moves the view up, but leaves it at the very end.
    if (movedUp && left > 1) {
      setFollowing(false);
    } else if (left <= NEAR) {
      setFollowing(true);
    }
  }, []);

  useEffect(() => {
    if (following) {
      toLatest();
    }
  }, [content, following, toLatest]);

  return { scroller, onScroll, following, toLatest };
}
