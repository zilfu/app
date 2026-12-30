import { cn } from "@zilfu/design/utils";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Gradient, type Tone } from "~/components/ui/gradient";

export function MoreLink({
  to,
  children,
  className,
}: {
  to: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "group/more inline-flex min-h-11 items-center gap-1.5 font-medium tight text-azure",
        className,
      )}
    >
      {children}
      <ArrowRight
        className="size-4 transition-transform group-hover/more:translate-x-1 motion-reduce:transition-none"
        aria-hidden
      />
    </Link>
  );
}

/** A card with a picture of the product above or below its text. With a tone it stands on a
 *  gradient, without one on the pale panel color. */
export function FeatureCard({
  title,
  body,
  to,
  more,
  tone,
  visual,
  className,
  visualClassName,
  flip = false,
}: {
  title: string;
  body: string;
  to?: string;
  more?: string;
  tone?: Tone;
  visual: React.ReactNode;
  className?: string;
  visualClassName?: string;
  flip?: boolean;
}) {
  return (
    <article
      className={cn(
        "relative isolate flex flex-col overflow-hidden rounded-3xl",
        tone ? "text-white" : "bg-mist",
        flip && "flex-col-reverse justify-end",
        className,
      )}
    >
      {tone && (
        <>
          <Gradient tone={tone} className="-z-10" />
          <div
            className={cn(
              "absolute inset-0 -z-10 from-deep/88 via-deep/30 to-transparent",
              flip ? "bg-linear-to-t" : "bg-linear-to-b",
            )}
          />
        </>
      )}
      <div className="p-6 sm:p-8">
        <h3 className="text-2xl heading sm:text-[1.75rem]">{title}</h3>
        <p
          className={cn(
            "mt-2.5 max-w-md leading-relaxed text-pretty",
            tone ? "text-white/95" : "text-slate",
          )}
        >
          {body}
        </p>
        {to && more && (
          <MoreLink to={to} className={cn("mt-2", tone && "text-white")}>
            {more}
          </MoreLink>
        )}
      </div>
      <div className={cn("relative min-h-64 grow", visualClassName)} aria-hidden>
        {visual}
      </div>
    </article>
  );
}
