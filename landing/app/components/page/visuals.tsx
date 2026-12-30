import { cn } from "@zilfu/design/utils";
import { Stage } from "~/components/page/feature-page";
import type { Tone } from "~/components/ui/gradient";
import { Shot, type ShotName } from "~/components/ui/shot";

const dialogs = new Set<ShotName>(["review", "inbox"]);

/** A screenshot that rises out of the bottom right corner of a gradient. The narrow dialogs stand in the
 *  middle instead. */
export function Window({
  name,
  tone,
  className,
  shotClassName,
  children,
}: {
  name: ShotName;
  tone?: Tone;
  className?: string;
  shotClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <Stage
      tone={tone}
      className={cn(
        "h-88 sm:h-[30rem]",
        name === "approvals" && "h-72",
        name === "report" && "h-84 sm:h-[42rem] lg:h-[34rem]",
        name === "inbox" && "h-72",
        name === "compose-comment" && "h-104 sm:aspect-[648/464] sm:h-auto",
        className,
      )}
    >
      <div
        className={cn(
          "absolute top-8 bottom-0 overflow-hidden bg-white shadow-lift sm:top-12",
          dialogs.has(name)
            ? "inset-x-6 rounded-t-2xl sm:inset-x-[13%]"
            : "right-0 left-6 rounded-tl-2xl sm:left-12",
        )}
      >
        <Shot
          name={name}
          alt=""
          className={cn(
            "w-full rounded-none shadow-none ring-0 sm:rounded-none",
            !dialogs.has(name) && "max-sm:w-[34rem] max-sm:max-w-none",
            name === "report" && "max-sm:w-[30rem]",
            name.startsWith("compose") && "max-sm:w-[176%]",
            name === "team" && "max-sm:w-[200%]",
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
    <figure
      className={cn("h-full overflow-hidden rounded-2xl bg-ink text-white shadow-lift", className)}
    >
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
