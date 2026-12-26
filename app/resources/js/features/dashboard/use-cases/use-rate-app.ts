import { router } from "@inertiajs/react";
import { useState } from "react";

/** Rating Zilfu: the stars light up on the tap, and the server keeps the last one. */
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
        // `flash` carries the product event; the rest of the page has not changed.
        only: ["rating", "flash"],
        onError: () => {
          return setStars(saved);
        },
      },
    );
  };

  return { stars, rate };
}
