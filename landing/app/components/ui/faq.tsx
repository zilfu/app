import { Plus } from "lucide-react";
import { Gradient, type Tone } from "~/components/ui/gradient";
import { Section } from "~/components/ui/section";

export type Question = { question: string; answer: string };

/** Questions on the right, and a way to ask one's own on the left. */
export function Faq({
  title = "Asked before buying.",
  items,
  tone = "azure",
  children,
}: {
  title?: string;
  items: readonly Question[];
  tone?: Tone;
  children?: React.ReactNode;
}) {
  return (
    <Section label="Questions">
      <div className="grid gap-10 lg:grid-cols-[22rem_1fr] lg:gap-16">
        <div className="flex flex-col gap-8 lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-[2rem] heading sm:text-[2.9rem]">{title}</h2>
          <div className="relative isolate hidden min-h-64 flex-col justify-end overflow-hidden rounded-3xl p-6 text-white lg:flex">
            <Gradient tone={tone} className="-z-10" />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-deep/85 via-deep/55 to-transparent" />
            <p className="text-xl leading-snug font-medium tight">Yours isn't here?</p>
            <p className="mt-1.5 text-white/90">
              Write to{" "}
              <a href="mailto:info@zilfu.app" className="font-medium underline underline-offset-4">
                info@zilfu.app
              </a>
              . The person who answers also builds it.
            </p>
          </div>
        </div>
        <div>
          <ul className="grid gap-2.5">
            {items.map((item, index) => {
              return (
                <li key={item.question}>
                  <details
                    open={index === 0}
                    className="group rounded-2xl bg-mist px-5 transition-colors open:bg-white open:shadow-float open:ring-1 open:ring-line sm:px-6"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4.5 text-lg leading-snug font-medium tight [&::-webkit-details-marker]:hidden">
                      <h3>{item.question}</h3>
                      <Plus
                        className="size-5 shrink-0 text-azure transition-transform group-open:rotate-45 motion-reduce:transition-none"
                        aria-hidden
                      />
                    </summary>
                    <p className="pb-6 leading-relaxed text-pretty text-slate sm:pr-10">
                      {item.answer}
                    </p>
                  </details>
                </li>
              );
            })}
          </ul>
          {children && (
            <div className="mt-8 leading-relaxed text-pretty text-slate">{children}</div>
          )}
        </div>
      </div>
    </Section>
  );
}
