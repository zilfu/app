import { cn } from "@zilfu/design/utils";

export function Section({
  id,
  className,
  children,
  label,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={cn(
        "mx-auto w-full max-w-[76rem] scroll-mt-24 px-4 py-14 sm:px-8 sm:py-20",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** A headline in two tones: the claim in black, the rest of the thought in gray. */
export function Heading({
  title,
  rest,
  lead,
  center = false,
  as: Tag = "h2",
  className,
}: {
  title: React.ReactNode;
  rest?: React.ReactNode;
  lead?: React.ReactNode;
  center?: boolean;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cn("max-w-4xl", center && "mx-auto text-center", className)}>
      <Tag
        className={cn(
          Tag === "h1"
            ? "text-[2.6rem] display sm:text-6xl lg:text-[4.25rem]"
            : "text-[2rem] heading sm:text-[2.9rem]",
        )}
      >
        {title}{" "}
        {rest && (
          <span className={cn("text-haze", center ? "block" : "inline-block max-lg:block")}>
            {rest}
          </span>
        )}
      </Tag>
      {lead && (
        <p
          className={cn(
            "mt-5 max-w-2xl text-lg leading-relaxed text-slate sm:text-xl sm:leading-relaxed",
            center ? "mx-auto text-balance" : "text-pretty",
          )}
        >
          {lead}
        </p>
      )}
    </div>
  );
}

/** A tinted panel with a big radius, used to group a section. */
export function Panel({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-3xl bg-mist sm:rounded-4xl",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
