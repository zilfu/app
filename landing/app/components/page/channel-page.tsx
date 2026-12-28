import { FinalCta } from "~/components/final-cta";
import { Blocks, Hero, Related, type Block } from "~/components/page/feature-page";
import { Faq, type Question } from "~/components/ui/faq";
import { NetworkTile } from "~/components/ui/network-icon";
import { Heading, Section } from "~/components/ui/section";
import { network, type NetworkKey } from "~/data/networks";

/** A limit of the network: the number, and what it applies to. */
export type Limit = readonly [value: string, of: string];

export function ChannelPage({
  on,
  title,
  rest,
  lead,
  picture,
  blocks,
  limits,
  honest,
  faq,
  related = [
    "/features/scheduling",
    "/features/approvals",
    "/features/analytics",
    "/features/multiple-accounts",
  ],
  final,
}: {
  on: NetworkKey;
  title: string;
  rest: string;
  lead: string;
  picture: React.ReactNode;
  blocks: Block[];
  limits: readonly Limit[];
  /** What the network lets no scheduler do. */
  honest: string;
  faq: readonly Question[];
  related?: string[];
  final: React.ComponentProps<typeof FinalCta>;
}) {
  const { name } = network(on);

  return (
    <>
      <main id="main-content">
        <Hero
          mark={<NetworkTile name={on} className="size-16 rounded-[1.35rem] [&_svg]:size-8" />}
          title={title}
          rest={rest}
          lead={lead}
        >
          {picture}
        </Hero>
        <Blocks blocks={blocks} />
        <Section>
          <Heading
            title={`What ${name} accepts.`}
            rest="We check it before you schedule."
            lead={honest}
          />
          <dl className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {limits.map(([value, of]) => {
              return (
                <div key={of} className="flex flex-col-reverse justify-end rounded-3xl bg-mist p-7">
                  <dt className="mt-2 text-lg leading-snug text-pretty text-slate">{of}</dt>
                  <dd className="text-[2.6rem] display">{value}</dd>
                </div>
              );
            })}
          </dl>
        </Section>
        <Faq title={`${name}, answered.`} items={faq} />
        <Related to={related} />
      </main>
      <FinalCta {...final} />
    </>
  );
}
