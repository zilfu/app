import { cn } from "@zilfu/design/utils";
import { Check, Clock } from "lucide-react";
import { NetworkIcon } from "~/components/ui/network-icon";
import { Photo } from "~/components/ui/shot";
import type { NetworkKey } from "~/data/networks";

/** Small drawings of the product. They sit next to a text that says the same, so screen readers
 *  skip them: wrap them in `aria-hidden`. */

export function Paper({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-2xl bg-white text-ink shadow-float ring-1 ring-deep/8", className)}
      {...props}
    />
  );
}

export function PostRow({
  photo,
  text,
  time,
  on,
  state,
  className,
}: {
  photo: string;
  text: string;
  time: string;
  on: NetworkKey[];
  state?: "waiting" | "approved" | "posted";
  className?: string;
}) {
  return (
    <Paper className={cn("flex items-center gap-3 p-2.5 pr-4", className)}>
      <Photo name={photo} className="size-12 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9375rem] font-medium tight">{text}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate tabular-nums">
          {on.map((name) => {
            return <NetworkIcon key={name} name={name} className="size-3.5" />;
          })}
          {time}
        </p>
      </div>
      {state && <StatusDot state={state} />}
    </Paper>
  );
}

function StatusDot({ state }: { state: "waiting" | "approved" | "posted" }) {
  const waiting = state === "waiting";

  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full text-white [&_svg]:size-3.5",
        waiting ? "bg-[#e39a1c]" : "bg-mint",
      )}
    >
      {waiting ? <Clock /> : <Check strokeWidth={3} />}
    </span>
  );
}

export function Note({
  tone = "ok",
  children,
  className,
}: {
  tone?: "ok" | "wait";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Paper
      className={cn(
        "flex w-fit items-center gap-2.5 rounded-full py-2 pr-4 pl-2 text-[0.9375rem] font-medium whitespace-nowrap tight",
        className,
      )}
    >
      <StatusDot state={tone === "ok" ? "approved" : "waiting"} />
      {children}
    </Paper>
  );
}

export function Bubble({
  from,
  dark = false,
  children,
  className,
}: {
  from: "you" | "them";
  /** Black instead of blue, so that it stands out on a gradient. */
  dark?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "w-fit max-w-[88%] rounded-3xl px-4.5 py-3 text-[0.9875rem] leading-snug tight",
        from === "you"
          ? cn("ml-auto rounded-br-md text-white", dark ? "bg-ink" : "bg-azure")
          : "rounded-bl-md bg-white text-ink",
        className,
      )}
    >
      {children}
    </div>
  );
}
