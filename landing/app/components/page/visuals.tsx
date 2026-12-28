import { cn } from "@zilfu/design/utils";
import { Stage } from "~/components/page/feature-page";
import { Shot, type ShotName } from "~/components/ui/shot";
import type { Hour } from "~/components/ui/sky";

/** A screenshot that rises out of the bottom right corner of a sky. */
export function Window({
  name,
  hour,
  className,
  shotClassName,
  children,
}: {
  name: ShotName;
  hour?: Hour;
  className?: string;
  shotClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <Stage
      hour={hour}
      className={cn("h-88 sm:h-[30rem]", name === "approvals" && "h-72", className)}
    >
      <div className="absolute top-8 right-0 bottom-0 left-6 overflow-hidden rounded-tl-2xl bg-white shadow-lift sm:top-12 sm:left-12">
        <Shot
          name={name}
          alt=""
          className={cn(
            "w-full rounded-none max-sm:w-[34rem] max-sm:max-w-none",
            name === "compose" && "max-sm:-ml-60",
            name === "approvals" && "max-sm:w-[52rem]",
            shotClassName,
          )}
        />
      </div>
      {children}
    </Stage>
  );
}

const token =
  /(\/\/.*|#.*)|("(?:[^"\\]|\\.)*")|\b(import|from|const|await|if|return|export)\b|\b(\d[\d_]*|true|false)\b/g;

/** Code with just enough color to be read at a glance. */
export function Code({
  title,
  children,
  className,
}: {
  title: string;
  children: string;
  className?: string;
}) {
  const parts: React.ReactNode[] = [];
  let end = 0;

  for (const match of children.matchAll(token)) {
    const [text, comment, string, keyword] = match;

    const color = comment
      ? "text-white/55"
      : string
        ? "text-[#a9dcc3]"
        : keyword
          ? "text-[#8fbcff]"
          : "text-[#ffcf9e]";

    parts.push(
      children.slice(end, match.index),
      <span key={match.index} className={color}>
        {text}
      </span>,
    );
    end = match.index + text.length;
  }

  parts.push(children.slice(end));

  return (
    <figure className={cn("overflow-hidden rounded-2xl bg-ink text-white shadow-lift", className)}>
      <figcaption className="border-b border-white/10 px-5 py-3 text-sm text-white/70">
        {title}
      </figcaption>
      <pre
        className="overflow-x-auto p-5 font-mono text-[0.8125rem] leading-relaxed"
        // The code can be wider than a phone, so the keyboard must be able to scroll it.
        tabIndex={0}
      >
        <code>{parts}</code>
      </pre>
    </figure>
  );
}
