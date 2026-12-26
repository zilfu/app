import { router } from "@inertiajs/react";
import { useState } from "react";

/** Rate the app. The stars change before the server answers. */
export function useRateApp(saved: number | null) {
  const [stars, setStars] = useState(saved);

  const rate = (next: number) => {
    setStars(next);

    router.post(
      "/rating",
      { stars: next },
      {
        preserveScroll: true,
        preserveState: true,
        // `flash` carries the product event.
        only: ["rating", "flash"],
        onError: () => {
          return setStars(saved);
        },
      },
    );
  };

  return { stars, rate };
}
