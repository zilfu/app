import { cn } from "@zilfu/design/utils";

const shots = {
  calendar: [2000, 1250],
  "calendar-grid": [1600, 1262],
  dashboard: [2000, 1250],
  analytics: [1600, 1262],
  approvals: [1600, 534],
  review: [1344, 1668],
  inbox: [1140, 1668],
  compose: [1600, 1328],
  "compose-accounts": [1600, 1328],
  "compose-bluesky": [1600, 1328],
  "compose-comment": [1600, 1221],
  "compose-tiktok": [1600, 1328],
  bio: [1600, 1606],
  agents: [1600, 1600],
  team: [1600, 1606],
  accounts: [1600, 1431],
  slots: [1600, 1600],
  api: [1600, 1600],
  report: [1500, 1417],
} as const;

export type ShotName = keyof typeof shots;

/** A screenshot of the app, taken from a demo workspace. */
export function Shot({
  name,
  alt,
  eager = false,
  className,
}: {
  name: ShotName;
  alt: string;
  eager?: boolean;
  className?: string;
}) {
  const [width, height] = shots[name];
  const small = name === "calendar" || name === "dashboard";

  return (
    <img
      src={`/images/app/${name}.webp`}
      srcSet={
        small ? `/images/app/${name}-sm.webp 1000w, /images/app/${name}.webp 2000w` : undefined
      }
      sizes={small ? "(min-width: 1024px) 1100px, 44rem" : undefined}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn(
        "block h-auto w-full rounded-xl bg-white shadow-lift ring-1 ring-deep/10 sm:rounded-2xl",
        className,
      )}
    />
  );
}

/** A phone that shows a page a client or a follower opens. */
export function Phone({
  name,
  alt,
  className,
  eager = false,
}: {
  name: "approve" | "bio";
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative w-64 rounded-[2.6rem] bg-ink p-2 shadow-lift ring-1 ring-black/40",
        className,
      )}
    >
      <div className="overflow-hidden rounded-[2.1rem] bg-white">
        <div className="flex h-8 items-center justify-between px-6 text-[0.7rem] font-semibold">
          <span>9:41</span>
          <span className="h-4 w-16 rounded-full bg-ink" />
          <span className="flex items-end gap-0.5" aria-hidden>
            {[4, 6, 8, 10].map((height) => {
              return <span key={height} className="w-[3px] rounded-sm bg-ink" style={{ height }} />;
            })}
          </span>
        </div>
        <img
          src={`/images/app/${name}-phone.webp`}
          alt={alt}
          width={780}
          height={1688}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="block h-auto w-full"
        />
      </div>
    </div>
  );
}

export function Photo({
  name,
  alt = "",
  className,
}: {
  name: string;
  alt?: string;
  className?: string;
}) {
  return (
    <img
      src={`/images/photos/${name}.webp`}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("block bg-frost object-cover", className)}
    />
  );
}
