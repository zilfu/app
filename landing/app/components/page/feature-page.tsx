import { cn } from "@zilfu/design/utils";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { ButtonLink, TrialButton } from "~/components/ui/button";
import { Faq, type Question } from "~/components/ui/faq";
import { Gradient, type Tone } from "~/components/ui/gradient";
import { Heading, Panel, Section } from "~/components/ui/section";
import { productPages } from "~/data/navigation";

export type Block = {
  title: string;
  body: string;
  points?: string[];
  link?: { label: string; to: string };
  visual: React.ReactNode;
};

/** A picture of the product on a gradient. A decorative one says nothing that the text doesn't. */
export function Stage({
  tone,
  decorative = true,
  className,
  children,
}: {
  tone?: Tone;
  decorative?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Panel className={cn("min-h-80", className)} aria-hidden={decorative || undefined}>
      {tone && <Gradient tone={tone} className="-z-10" />}
      {children}
    </Panel>
  );
}

export function Hero({
  title,
  rest,
  lead,
  second = { label: "See the prices", href: "/pricing" },
  mark,
  children,
}: {
  title: string;
  rest?: string;
  lead: string;
  second?: { label: string; href: string };
  mark?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="px-4 pt-14 sm:px-8 sm:pt-24">
      <div className="text-center">
        {mark && <div className="mb-7 flex justify-center">{mark}</div>}
        <Heading as="h1" center title={title} rest={rest} lead={lead} className="max-w-5xl" />
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <TrialButton size="lg" />
          <ButtonLink href={second.href} look="sky" size="lg">
            {second.label}
          </ButtonLink>
        </div>
        <p className="mt-4 text-slate">No card. Nothing to cancel.</p>
      </div>
      {children && <div className="mx-auto mt-12 max-w-[72rem] sm:mt-16">{children}</div>}
    </section>
  );
}

/** Text and picture side by side, the picture on alternating sides. */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <Section className="grid gap-16 sm:gap-24">
      {blocks.map((block, index) => {
        return (
          <div
            key={block.title}
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14"
          >
            <div
              className={cn(
                "lg:col-span-5",
                index % 2 === 1 && "lg:order-last lg:col-span-5 lg:pl-2",
              )}
            >
              <h2 className="text-[2rem] heading sm:text-[2.6rem]">{block.title}</h2>
              <p className="mt-5 text-lg leading-relaxed text-pretty text-slate">{block.body}</p>
              {block.points && (
                <ul className="mt-6 grid gap-3">
                  {block.points.map((point) => {
                    return (
                      <li key={point} className="flex gap-3 font-medium tight text-pretty">
                        <Check
                          className="mt-0.5 size-5 shrink-0 text-azure"
                          strokeWidth={2.75}
                          aria-hidden
                        />
                        {point}
                      </li>
                    );
                  })}
                </ul>
              )}
              {block.link && (
                <Link
                  to={block.link.to}
                  className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-medium tight text-azure underline-offset-4 hover:underline"
                >
                  {block.link.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
            </div>
            <div className="lg:col-span-7">{block.visual}</div>
          </div>
        );
      })}
    </Section>
  );
}

/** What the reader does today, and what they do after. */
export function Swaps({
  title = "What you stop doing.",
  rest,
  swaps,
}: {
  title?: string;
  rest?: string;
  swaps: readonly (readonly [today: string, after: string])[];
}) {
  return (
    <Section>
      <Heading title={title} rest={rest} />
      <div className="mt-10 rounded-3xl bg-mist p-3 sm:rounded-4xl sm:p-4">
        <div className="hidden grid-cols-2 px-8 py-4 font-medium text-slate md:grid" aria-hidden>
          <span>Today</span>
          <span className="pl-4">With Zilfu</span>
        </div>
        <ul className="grid gap-1.5">
          {swaps.map(([today, after]) => {
            return (
              <li
                key={after}
                className="grid gap-2 rounded-2xl bg-white p-5 text-lg leading-snug text-pretty md:grid-cols-2 md:gap-8 md:px-8"
              >
                <span className="text-slate">
                  <span className="sr-only">Today: </span>
                  {today}
                </span>
                <span className="flex gap-3 font-medium tight">
                  <Check
                    className="mt-0.5 size-5 shrink-0 text-azure"
                    strokeWidth={2.75}
                    aria-hidden
                  />
                  <span>
                    <span className="sr-only">With Zilfu: </span>
                    {after}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

export function Related({ to, title = "Also on the $19 plan." }: { to: string[]; title?: string }) {
  const items = to.map((path) => {
    return productPages.find((item) => {
      return item.to === path;
    })!;
  });

  return (
    <Section label="More features">
      <Heading title={title} />
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                className="group flex h-full min-h-36 flex-col justify-between rounded-3xl bg-mist p-6 transition-colors hover:bg-frost"
              >
                <ArrowRight
                  className="size-5 text-azure transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden
                />
                <span>
                  <span className="block text-xl font-semibold tight">{item.label}</span>
                  <span className="mt-0.5 block text-slate">{item.blurb}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function FeaturePage({
  hero,
  children,
  blocks,
  swaps,
  faq,
  faqTitle,
  related,
  final,
}: {
  hero: React.ReactNode;
  /** Sections of this page alone, between the blocks and the swaps. */
  children?: React.ReactNode;
  blocks: Block[];
  swaps: { title?: string; rest?: string; rows: readonly (readonly [string, string])[] };
  faq: readonly Question[];
  faqTitle?: string;
  related: string[];
  final: React.ComponentProps<typeof FinalCta>;
}) {
  return (
    <>
      <main id="main-content">
        {hero}
        <Blocks blocks={blocks} />
        {children}
        <Swaps title={swaps.title} rest={swaps.rest} swaps={swaps.rows} />
        <Faq title={faqTitle} items={faq} />
        <Related to={related} />
      </main>
      <FinalCta {...final} />
    </>
  );
}
