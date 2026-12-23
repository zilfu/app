import { Button } from "@zilfu/design/button";
import { ArrowRight } from "lucide-react";
import { appUrl } from "~/data/docs";

export function FinalCta() {
  return (
    <section className="rounded-t-[2.5rem] bg-linear-150 from-[#4f8dff] to-[#1f56e0] px-4 py-22 text-center text-white sm:py-28">
      <h2 className="mx-auto max-w-4xl text-[clamp(2.125rem,5.8vw,3.875rem)] leading-[1.05] font-semibold tracking-tight text-balance">
        Your whole social, <em className="text-white/70">handled.</em>
      </h2>
      <p className="mx-auto mt-4.5 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">
        Plan, approve and publish every account from one place.
        <br className="hidden sm:inline" /> Start for free. No credit card required.
      </p>
      <Button
        asChild
        variant="outline"
        size="lg"
        className="mt-8 h-12 border-transparent bg-white px-5 text-base text-neutral-950 hover:not-disabled:bg-white/85"
      >
        <a href={appUrl("/signup")}>
          Start for free
          <ArrowRight aria-hidden />
        </a>
      </Button>
    </section>
  );
}
