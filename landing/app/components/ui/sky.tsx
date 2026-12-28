import { cn } from "@zilfu/design/utils";

/** The skies of the site, from morning to night. */
export type Hour = "dawn" | "noon" | "day" | "dusk" | "night";

/** A rendered sky that fills its container. The container needs `relative` and `overflow-hidden`. */
export function Sky({
  hour,
  drift = false,
  eager = false,
  className,
}: {
  hour: Hour;
  drift?: boolean;
  eager?: boolean;
  className?: string;
}) {
  return (
    <img
      src={`/images/sky/${hour}.webp`}
      srcSet={`/images/sky/${hour}-sm.webp 960w, /images/sky/${hour}.webp 2000w`}
      sizes="(min-width: 1024px) 100vw, 900px"
      width={2000}
      height={1167}
      alt=""
      aria-hidden
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      className={cn(
        "pointer-events-none absolute inset-0 size-full object-cover select-none",
        drift && "animate-drift",
        className,
      )}
    />
  );
}
