import { cn } from "@zilfu/design/utils";

/** The gradients of the site, from the lightest blue to the darkest. */
export type Tone = "sky" | "azure" | "cobalt" | "navy" | "ink";

/** A soft gradient with a fine grain that fills its container. It has no lines or edges, so that text
 *  stays easy to read on it, and its light sits at the right. The container needs `relative` and
 *  `overflow-hidden`. */
export function Gradient({
  tone,
  drift = false,
  eager = false,
  className,
}: {
  tone: Tone;
  drift?: boolean;
  eager?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("pointer-events-none absolute inset-0 select-none", className)} aria-hidden>
      <img
        src={`/images/gradients/${tone}.webp`}
        srcSet={`/images/gradients/${tone}-sm.webp 960w, /images/gradients/${tone}.webp 2000w`}
        sizes="(min-width: 640px) max(100vw, 1500px), 900px"
        width={2000}
        height={1167}
        alt=""
        decoding="async"
        loading={eager ? "eager" : "lazy"}
        className={cn("absolute inset-0 size-full object-cover", drift && "animate-drift")}
      />
      {/* The grain is a tile of its own, because inside the pictures it would make them ten times
          as heavy. */}
      <span className="absolute inset-0 bg-[url(/images/gradients/grain.webp)] bg-size-[8rem]" />
    </span>
  );
}
