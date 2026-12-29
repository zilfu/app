import { cn } from "@zilfu/design/utils";
import { network, type NetworkKey } from "~/data/networks";

/** The icon of a network, in its own color. */
export function NetworkIcon({ name, className }: { name: NetworkKey; className?: string }) {
  const { icon: Icon, color } = network(name);

  return <Icon className={cn("size-4 shrink-0", className)} style={{ color }} aria-hidden />;
}

/** The icon on a white tile, for use on photos and gradients. */
export function NetworkTile({ name, className }: { name: NetworkKey; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-11 place-items-center rounded-xl bg-white shadow-float [&_svg]:size-1/2",
        className,
      )}
    >
      <NetworkIcon name={name} />
    </span>
  );
}
