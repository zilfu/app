import { Check } from "lucide-react";
import { FinalCta } from "~/components/final-cta";
import { Bill } from "~/components/home/bill";
import { ButtonLink } from "~/components/ui/button";
import { Faq } from "~/components/ui/faq";
import { PlanCards } from "~/components/ui/plan-cards";
import { Heading, Section } from "~/components/ui/section";
import { featureGroups, formatLimit, formatPrice, type Pricing } from "~/data/pricing";
import type { PageHandle } from "~/layouts/app-layout";
import { openGraphImage, siteOrigin } from "~/lib/meta";
import { getPricing } from "~/lib/pricing.server";
import type { Route } from "./+types/pricing";

export const handle: PageHandle = { tone: "cobalt" };

export async function loader() {
  return getPricing();
}

export const headers: Route.HeadersFunction = ({ errorHeaders, loaderHeaders }) => {
  return errorHeaders ?? loaderHeaders;
};

function pricingFaq(pricing: Pricing) {
  const capacity = pricing.plans
    .map((plan) => {
      return `${plan.label} ${plan.account_limit}`;
    })
    .join(", ");

  const trialPlan = pricing.plans.find((plan) => {
    return plan.trial_available;
  });

  const trial = trialPlan && pricing.trial_days > 0;

  const unlimitedPosts = pricing.plans.every((plan) => {
    return plan.monthly_post_limit === null;
  });

  const unlimitedTeam = pricing.plans.every((plan) => {
    return plan.team_member_limit === null;
  });

  return [
    {
      question: "Do I need a credit card to get started?",
      answer: trial
        ? `No. The trial runs for ${pricing.trial_days} days on the ${trialPlan.label} plan, and we don't ask for a card. Add one whenever you want to keep going. If you don't, nothing is charged and your accounts pause.`
        : "Yes. Every plan takes your card and starts billing at checkout.",
    },
    {
      question: "What's the difference between the plans?",
      answer: `Choose the social-account capacity you need: ${capacity}. Scheduling, analytics, bio pages, webhooks, API access, and unlimited workspaces are available on every plan.`,
    },
    {
      question: "Is there a monthly post limit?",
      answer: unlimitedPosts
        ? "No. Every plan includes unlimited posts across every workspace you own. Your plan determines how many social accounts you can connect, not how many posts you can publish."
        : `Monthly post allowances are ${pricing.plans
            .map((plan) => {
              return `${plan.label}: ${formatLimit(plan.monthly_post_limit)}`;
            })
            .join(", ")}. These limits are pooled across your workspaces.`,
    },
    {
      question: "Can I switch plans?",
      answer:
        "Yes, anytime from the Subscription page. Stripe prorates the change automatically. If you downgrade to a plan with fewer accounts than you currently have connected, you'll need to disconnect a few first.",
    },
    {
      question: "Are features restricted to higher tiers?",
      answer:
        "No. Every plan includes team invitations, collaborative approvals, analytics, bio pages, webhooks, API access, and unlimited workspaces. Higher tiers increase your connected-account capacity.",
    },
    {
      question: "Can I cancel anytime?",
      answer: `Yes. Cancel from your account settings whenever you like. ${trial ? "Starting is free with no card, so there's nothing to cancel if you decide not to continue. " : ""}Cancellations take effect at the end of your current billing period: you keep full access until then, then paid access ends until you resubscribe. No exit fees.`,
    },
    {
      question: "Do you charge per teammate or seat?",
      answer: unlimitedTeam
        ? "No. Every plan includes unlimited teammates. The paid price never increases when you add people."
        : `Each plan includes its team allowance in the monthly price: ${pricing.plans
            .map((plan) => {
              return `${plan.label}: ${formatLimit(plan.team_member_limit)}`;
            })
            .join(", ")}.`,
    },
  ];
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  const title = "Pricing: Every Feature on Every Plan | Zilfu";
  const url = `${siteOrigin}/pricing`;

  const description = loaderData
    ? `Simple tiered pricing. Plans from ${formatPrice(
        Math.min(
          ...loaderData.plans.map((plan) => {
            return plan.monthly_price_cents;
          }),
        ),
        loaderData.currency,
      )}/month. Scheduling, approvals, analytics, and unlimited workspaces on every plan.`
    : "Compare Zilfu plans for social media scheduling, approvals, and analytics.";

  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "Zilfu" },
    { property: "og:image", content: openGraphImage("/pricing") },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: openGraphImage("/pricing") },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Zilfu", item: `${siteOrigin}/` },
          { "@type": "ListItem", position: 2, name: "Pricing", item: url },
        ],
      },
    },
    ...(loaderData
      ? [
          {
            "script:ld+json": {
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Zilfu",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              url,
              offers: loaderData.plans.map((plan) => {
                return {
                  "@type": "Offer",
                  name: plan.label,
                  price: plan.monthly_price_cents / 100,
                  priceCurrency: loaderData.currency,
                  url,
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: plan.monthly_price_cents / 100,
                    priceCurrency: loaderData.currency,
                    billingDuration: "P1M",
                  },
                };
              }),
            },
          },
          {
            "script:ld+json": {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: pricingFaq(loaderData).map(({ question, answer }) => {
                return {
                  "@type": "Question",
                  name: question,
                  acceptedAnswer: { "@type": "Answer", text: answer },
                };
              }),
            },
          },
        ]
      : []),
  ];
};

// Every plan has every feature, so one list says it better than four identical columns.
const everyPlan = featureGroups
  .map((group) => {
    return {
      title: group.title,
      features: group.features.filter((feature) => {
        return feature.kind === "included";
      }),
    };
  })
  .filter((group) => {
    return group.features.length > 0;
  });

function EveryFeature() {
  return (
    <div className="border-b border-line">
      {everyPlan.map((group) => {
        return (
          <section
            key={group.title}
            className="grid gap-x-10 gap-y-6 border-t border-line py-10 lg:grid-cols-[16rem_1fr]"
          >
            <h3 className="text-2xl heading">{group.title}</h3>
            <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {group.features.map((feature) => {
                return (
                  <div key={feature.label} className="relative pl-8">
                    <Check
                      className="absolute top-0.5 left-0 size-5 text-azure"
                      strokeWidth={2.75}
                      aria-hidden
                    />
                    <dt className="font-semibold tight">{feature.label}</dt>
                    <dd className="mt-1 leading-relaxed text-pretty text-slate">
                      {feature.description}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        );
      })}
    </div>
  );
}

export default function Page({ loaderData: pricing }: Route.ComponentProps) {
  return (
    <>
      <main id="main-content">
        <section className="px-4 pt-16 sm:px-8 sm:pt-24">
          <Heading
            as="h1"
            center
            title="Count your accounts."
            rest="That's your price."
            lead="Teammates, clients, posts and workspaces are free on every plan, however many there are. Every feature is on every plan too."
          />
          <div className="mx-auto mt-12 max-w-[72rem] rounded-3xl bg-mist p-3 sm:mt-16 sm:rounded-4xl sm:p-4">
            <h2 className="sr-only">Pricing plans</h2>
            <PlanCards
              plans={pricing.plans.map((plan) => {
                return {
                  key: plan.key,
                  name: plan.label,
                  accounts: plan.account_limit,
                  price: formatPrice(plan.monthly_price_cents, pricing.currency),
                  trial: plan.trial_available && pricing.trial_days > 0,
                };
              })}
            />
          </div>
          <p className="mt-6 text-center text-pretty text-slate">
            Billed monthly in {pricing.currency}. Cancel any time and keep access until the period
            ends. More than 300 accounts?{" "}
            <a
              href="mailto:info@zilfu.app"
              className="font-medium text-azure underline-offset-4 hover:underline"
            >
              Email us
            </a>
            .
          </p>
        </section>

        <Section>
          <Heading
            title="What the same month costs elsewhere."
            rest="Move the dials to your team."
          />
          <div className="mt-10">
            <Bill />
          </div>
          <p className="mt-4 px-2 text-sm leading-relaxed text-pretty text-slate">
            Public prices from December 2026, per month at the yearly rate. Zilfu's price is month
            to month.
          </p>
        </Section>

        <Section>
          <Heading
            title="All of it, on all of them."
            rest="Read the list. Look for the catch."
            lead="Accounts are pooled across every workspace in your organization."
          />
          <div className="mt-10">
            <EveryFeature />
          </div>
        </Section>

        <Faq title="Money questions." items={pricingFaq(pricing)} tone="cobalt" />
      </main>
      <FinalCta
        title="Seven days."
        rest="No card. Your real accounts."
        lead="Connect what you run today and schedule next week for real. If it doesn't earn its $19, close the tab. There is nothing to cancel."
      />
    </>
  );
}

export function ErrorBoundary() {
  return (
    <main id="main-content" className="px-5 py-28 text-center sm:py-40">
      <Heading
        as="h1"
        center
        title="Our prices are taking a minute."
        lead="We couldn't load the current plans. They start at $19 a month for 10 accounts. Try again shortly."
      />
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/pricing" size="lg">
          Try again
        </ButtonLink>
        <ButtonLink href="/" look="sky" size="lg">
          Back to the home page
        </ButtonLink>
      </div>
    </main>
  );
}
