import { cn } from "@zilfu/design/utils";
import { ArrowRight, Check } from "lucide-react";
import { Fragment } from "react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { ButtonLink, TrialButton } from "~/components/ui/button";
import { Faq, type Question } from "~/components/ui/faq";
import { Heading, Panel, Section } from "~/components/ui/section";
import { Shot } from "~/components/ui/shot";
import { Sky } from "~/components/ui/sky";
import { money, type Plan } from "~/data/plans";

/** What is compared, Zilfu, the other tool, and who is ahead. `null` is a tie. */
export type Row = [feature: string, zilfu: string, rival: string, winner: string | null];

export type Comparison = {
  /** The name of the other tool. */
  name: string;
  title: string;
  rest: string;
  lead: string;
  /** The first price of the other tool, as it stands above the table. */
  from: string;
  gist: { title: string; rest: string; body: string };
  table: { title: string; rows: Row[] }[];
  verdict: string;
  disclaimer: string;
  bills: { who: string; setup: string; tier: string; total: number; plan: Plan }[];
  /** Which of the bills stands in the hero. */
  heroBill: number;
  billNote: string;
  reasons: {
    title: string;
    lead?: string;
    items: readonly {
      label: string;
      figure: string;
      body: string;
      source?: string;
      rival?: string;
    }[];
  };
  switching: string;
  steps: readonly { title: string; body: string; time: string }[];
  faq: readonly Question[];
  others: readonly (readonly [name: string, path: string])[];
  /** Articles that compare more tools. */
  articles?: readonly (readonly [title: string, path: string])[];
};

function yearly(bill: Comparison["bills"][number]) {
  return (bill.total - bill.plan.price) * 12;
}

/** Two bills for the same team, side by side. */
function Bills({ name, bill }: { name: string; bill: Comparison["bills"][number] }) {
  return (
    <Panel className="mx-auto max-w-5xl p-4 sm:p-12 lg:px-20">
      <Sky hour="dusk" eager className="-z-10" />
      <div className="grid items-end gap-3 sm:grid-cols-2 sm:gap-5">
        <div className="rounded-2xl bg-white/95 p-6 sm:p-8">
          <p className="flex justify-between gap-4 font-medium">
            <span className="text-lg font-semibold tight">{name}</span>
            <span className="text-slate">{bill.tier}</span>
          </p>
          <p className="mt-8 text-6xl display text-slate line-through decoration-[#d23b3b] decoration-[0.07em] sm:text-7xl">
            {money(bill.total)}
          </p>
          <p className="mt-3 text-slate">a month, for {bill.setup.toLowerCase()}</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-lift sm:-mb-5 sm:p-8 sm:pb-12">
          <p className="flex justify-between gap-4 font-medium">
            <span className="text-lg font-semibold tight">Zilfu</span>
            <span className="text-slate">{bill.plan.name}</span>
          </p>
          <p className="mt-8 text-7xl display text-azure sm:text-8xl">{money(bill.plan.price)}</p>
          <p className="mt-3">a month, for the same. Everyone included.</p>
        </div>
      </div>
      <p className="mt-6 px-2 text-center text-2xl heading text-white sm:mt-12 sm:text-3xl">
        You keep {money(yearly(bill))} a year.
      </p>
    </Panel>
  );
}

function AllBills({ comparison }: { comparison: Comparison }) {
  return (
    <ul className="grid gap-2.5">
      {comparison.bills.map((bill) => {
        return (
          <li
            key={bill.who}
            className="grid gap-5 rounded-2xl bg-mist p-5 sm:rounded-3xl sm:px-8 sm:py-6 lg:grid-cols-[1fr_1.25fr] lg:items-center"
          >
            <div>
              <h3 className="text-xl font-semibold tight">{bill.who}</h3>
              <p className="mt-1 text-pretty text-slate">{bill.setup}</p>
            </div>
            <dl className="grid grid-cols-3 gap-4 [&_dd]:mt-1 [&_dd]:text-2xl [&_dd]:font-semibold [&_dd]:tracking-tight [&_dd]:tabular-nums sm:[&_dd]:text-[1.75rem] [&_dt]:text-sm [&_dt]:text-slate [&>div]:flex [&>div]:flex-col [&>div]:justify-between">
              <div>
                <dt>
                  {comparison.name} {bill.tier}
                </dt>
                <dd className="text-slate">{money(bill.total)}</dd>
              </div>
              <div>
                <dt>Zilfu {bill.plan.name}</dt>
                <dd>{money(bill.plan.price)}</dd>
              </div>
              <div>
                <dt>You keep, a year</dt>
                <dd className="text-azure">{money(yearly(bill))}</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

function Value({ text, ahead, behind }: { text: string; ahead: boolean; behind: boolean }) {
  return (
    <span
      className={cn(
        "flex gap-2 text-pretty",
        ahead && "font-semibold text-ink",
        behind && "text-slate",
      )}
    >
      {ahead && <Check className="mt-1 size-4 shrink-0 text-azure" strokeWidth={3} aria-hidden />}
      <span>
        {text}
        {ahead && <span className="sr-only"> (ahead)</span>}
      </span>
    </span>
  );
}

function Table({ comparison }: { comparison: Comparison }) {
  const { name, from, table } = comparison;

  return (
    <table className="block w-full text-left sm:table sm:table-fixed">
      <caption className="sr-only">Zilfu next to {name}</caption>
      <thead className="sticky top-22 z-10 hidden bg-white/95 backdrop-blur sm:table-header-group">
        <tr className="[&_th]:border-b [&_th]:border-line [&_th]:py-5 [&_th]:align-bottom">
          <th scope="col">
            <span className="sr-only">Feature</span>
          </th>
          <th scope="col">
            <span className="block text-2xl heading">Zilfu</span>
            <span className="font-normal text-slate">From $19 / month</span>
          </th>
          <th scope="col">
            <span className="block text-2xl heading">{name}</span>
            <span className="font-normal text-slate">{from}</span>
          </th>
        </tr>
      </thead>
      {table.map((group) => {
        return (
          <tbody key={group.title} className="block sm:table-row-group">
            <tr className="block sm:table-row">
              <th
                scope="colgroup"
                colSpan={3}
                className="block pt-9 pb-2 text-lg font-semibold tight sm:table-cell"
              >
                {group.title}
              </th>
            </tr>
            {group.rows.map(([feature, zilfu, rival, winner]) => {
              const ours = winner === "zilfu";
              const theirs = winner !== null && !ours;

              return (
                <tr
                  key={feature}
                  className="grid grid-cols-2 gap-x-4 border-b border-line py-4 sm:table-row sm:py-0 sm:[&>*]:py-4 sm:[&>*]:pr-6 sm:[&>*]:align-top"
                >
                  <th
                    scope="row"
                    className="col-span-2 mb-2 font-medium tight text-pretty sm:mb-0 sm:font-normal sm:text-slate"
                  >
                    {feature}
                  </th>
                  <td>
                    <span className="mb-0.5 block text-sm text-slate sm:hidden">Zilfu</span>
                    <Value text={zilfu} ahead={ours} behind={theirs} />
                  </td>
                  <td>
                    <span className="mb-0.5 block text-sm text-slate sm:hidden">{name}</span>
                    <Value text={rival} ahead={theirs} behind={ours} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        );
      })}
    </table>
  );
}

const included = [
  ["Unlimited teammates", "/features/team"],
  ["Approvals", "/features/approvals"],
  ["Analytics and reports", "/features/analytics"],
  ["Comment inbox", "/features/inbox"],
  ["Link in bio", "/features/link-in-bio"],
  ["API", "/features/api"],
] as const;

export function ComparePage({ comparison }: { comparison: Comparison }) {
  const { name, others } = comparison;

  const theirs = comparison.table.flatMap((group) => {
    return group.rows.filter((row) => {
      return row[3] !== null && row[3] !== "zilfu";
    });
  });

  return (
    <>
      <main id="main-content">
        <section className="px-5 pt-16 text-center sm:px-8 sm:pt-24">
          <Heading
            as="h1"
            center
            title={comparison.title}
            rest={comparison.rest}
            lead={comparison.lead}
            className="max-w-5xl"
          />
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <TrialButton size="lg" />
            <ButtonLink href="#compare" look="sky" size="lg">
              Compare line by line
            </ButtonLink>
          </div>
          <p className="mt-4 text-slate">No card. Nothing to cancel.</p>
          <div className="mt-12 text-left sm:mt-16">
            <Bills name={name} bill={comparison.bills[comparison.heroBill]} />
          </div>
        </section>

        <Section className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <Heading title={comparison.gist.title} rest={comparison.gist.rest} />
          <div>
            <p className="text-xl leading-relaxed text-pretty text-slate">{comparison.gist.body}</p>
            <p className="mt-8 font-semibold tight">On the $19 plan, without asking:</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {included.map(([label, path]) => {
                return (
                  <li key={path}>
                    <Link
                      to={path}
                      className="inline-flex h-11 items-center rounded-full bg-mist px-4 font-medium tight transition-colors hover:bg-frost"
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </Section>

        <Section>
          <Heading title="Same team." rest="Two bills." lead={comparison.billNote} />
          <div className="mt-10">
            <AllBills comparison={comparison} />
          </div>
        </Section>

        <Section>
          <Heading title={comparison.reasons.title} lead={comparison.reasons.lead} />
          <ul className="mt-10 grid gap-3 lg:grid-cols-3">
            {comparison.reasons.items.map((item, index) => {
              return (
                <li
                  key={item.label}
                  className={cn(
                    "flex flex-col rounded-3xl p-7 sm:p-8",
                    index === 0 ? "bg-ink text-white" : index === 1 ? "bg-air" : "bg-mist",
                  )}
                >
                  <p className={index === 0 ? "text-white/70" : "text-ink/65"}>{item.label}</p>
                  <h3 className="mt-2 text-[1.75rem] heading">{item.figure}</h3>
                  <p
                    className={cn(
                      "mt-4 leading-relaxed text-pretty",
                      index === 0 ? "text-white/85" : "text-ink/80",
                    )}
                  >
                    {item.body}
                  </p>
                  <p
                    className={cn(
                      "mt-auto pt-8 text-sm leading-relaxed text-pretty",
                      index === 0 ? "text-white/70" : "text-ink/65",
                    )}
                  >
                    {item.rival ? `${name}: ${item.rival}` : `Source: ${item.source}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section id="compare">
          <Heading title={`Zilfu and ${name},`} rest="line by line." lead={comparison.verdict} />
          <div className="mt-8">
            <Table comparison={comparison} />
          </div>
          <p className="mt-6 text-sm leading-relaxed text-pretty text-slate">
            {comparison.disclaimer}
          </p>
        </Section>

        {theirs.length > 0 && (
          <Section>
            <div className="grid gap-8 rounded-3xl bg-mist p-7 sm:rounded-4xl sm:p-12 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
              <Heading title={`Stay with ${name}`} rest="if you live on one of these." />
              <ul className="grid content-start gap-x-8 sm:grid-cols-2">
                {theirs.map(([feature, , rival]) => {
                  return (
                    <li key={feature} className="border-b border-air py-3.5">
                      <span className="block font-semibold tight">{feature}</span>
                      <span className="text-slate">{rival}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Section>
        )}

        <Section>
          <Panel className="grid grid-cols-1 lg:grid-cols-2">
            <div className="p-7 sm:p-12">
              <Heading
                title="Switch before lunch."
                rest="No export needed."
                lead={comparison.switching}
              />
              <ol className="mt-9 grid gap-6">
                {comparison.steps.map((step, index) => {
                  return (
                    <li key={step.title} className="flex gap-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white font-semibold shadow-float">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="pt-1.5 text-lg font-semibold tight">
                          {step.title} <span className="font-normal text-slate">{step.time}</span>
                        </h3>
                        <p className="mt-1 leading-relaxed text-pretty text-slate">{step.body}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <TrialButton className="mt-10">
                Leave {name}
                <ArrowRight aria-hidden />
              </TrialButton>
            </div>
            <div className="relative min-h-80 overflow-hidden" aria-hidden>
              <Sky hour="day" />
              <Shot
                name="accounts"
                alt=""
                className="absolute top-10 left-8 w-[40rem] max-w-none sm:top-14 sm:left-14"
              />
            </div>
          </Panel>
        </Section>

        <Faq title={`Leaving ${name}, answered.`} items={comparison.faq} hour="dawn">
          <p>
            Still looking? See Zilfu next to{" "}
            {others.map(([other, path], index) => {
              return (
                <Fragment key={path}>
                  <Link
                    to={path}
                    className="font-medium text-azure underline-offset-4 hover:underline"
                  >
                    {other}
                  </Link>
                  {index < others.length - 2 ? ", " : index === others.length - 2 ? " and " : ""}
                </Fragment>
              );
            })}
            .{" "}
            {comparison.articles?.map(([title, path]) => {
              return (
                <Fragment key={path}>
                  Or read about{" "}
                  <Link
                    to={path}
                    className="font-medium text-azure underline-offset-4 hover:underline"
                  >
                    {title}
                  </Link>
                  .{" "}
                </Fragment>
              );
            })}
            Running an agency? Start with{" "}
            <Link
              to="/for/agencies"
              className="font-medium text-azure underline-offset-4 hover:underline"
            >
              Zilfu for agencies
            </Link>
            .
          </p>
        </Faq>
      </main>
      <FinalCta
        title={`Let ${name} send its last bill.`}
        rest="Keep the difference."
        lead="Try Zilfu for 7 days next to what you have now. We don't ask for a card, so the only thing you can lose is the old invoice."
      />
    </>
  );
}
