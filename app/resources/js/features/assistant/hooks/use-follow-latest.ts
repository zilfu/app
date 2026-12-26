import { useCallback, useEffect, useRef, useState } from "react";

/** The distance from the end, in pixels, that still counts as the end. */
const NEAR = 48;

/** Keep the newest line in view, until the user scrolls up. */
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

    // A shorter page also moves the view up, but only to its end.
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
