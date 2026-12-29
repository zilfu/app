import { ButtonLink, TrialButton } from "~/components/ui/button";
import { Gradient, type Tone } from "~/components/ui/gradient";

/** The last thing on a page: the offer again, on a dark gradient. */
export function FinalCta({
  title = "It's Sunday night.",
  rest = "Next week is already posted.",
  lead = "Write it once, pick the days, close the laptop. Try all of it for 7 days. We don't ask for a card, so there is nothing to cancel.",
  tone = "navy",
}: {
  title?: string;
  rest?: string;
  lead?: string;
  tone?: Tone;
}) {
  return (
    <section
      aria-label="Start your trial"
      className="mx-auto w-full max-w-[76rem] px-4 pt-8 sm:px-8 sm:pt-12"
    >
      <div className="relative isolate overflow-hidden rounded-3xl px-6 py-24 text-center text-white sm:rounded-4xl sm:py-36">
        <Gradient tone={tone} drift className="-z-10" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_50%_50%,rgb(11_20_60/0.62),rgb(11_20_60/0.28))]" />
        <h2 className="mx-auto max-w-4xl text-[2.6rem] display sm:text-7xl">
          <span className="block">{title}</span> <span className="block">{rest}</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-balance text-white/95 sm:text-xl sm:leading-relaxed">
          {lead}
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <TrialButton look="white" size="lg" />
          <ButtonLink href="/pricing" look="glass" size="lg">
            See the prices
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
