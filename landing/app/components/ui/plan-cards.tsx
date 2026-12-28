import { cn } from "@zilfu/design/utils";
import { Check } from "lucide-react";
import { buttonClass, TrialButton } from "~/components/ui/button";
import { appUrl } from "~/data/docs";

export type PlanCard = {
  key: string;
  name: string;
  accounts: number;
  price: string;
  trial: boolean;
};

const lines: Record<string, { who: string; per: string }> = {
  pro: { who: "One brand, or a handful.", per: "Every feature on this page" },
  growth: { who: "A few clients, a small team.", per: "Everything in Pro, 3× the accounts" },
  business: { who: "An agency with real volume.", per: "Everything in Pro, 10× the accounts" },
  scale: { who: "Many brands, many places.", per: "Everything in Pro, 30× the accounts" },
};

const everywhere = ["Unlimited teammates", "Unlimited posts", "Unlimited workspaces"];

/** The four plans. The only thing that differs is the number of accounts, so it is the headline of
 *  each card. */
export function PlanCards({ plans }: { plans: PlanCard[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {plans.map((plan) => {
        const first = plan.trial;

        return (
          <li
            key={plan.key}
            className={cn(
              "flex flex-col rounded-2xl p-6 sm:rounded-3xl sm:p-7",
              first ? "bg-ink text-white shadow-lift" : "bg-white shadow-float",
            )}
          >
            <h3 className="flex items-center justify-between text-lg font-semibold tight">
              {plan.name}
              {first && (
                <span className="rounded-full bg-air px-3 py-1 text-sm font-medium text-deep">
                  7 days free
                </span>
              )}
            </h3>
            <p className="mt-7 text-[2.4rem] display xl:text-[2.05rem]">{plan.accounts} accounts</p>
            <p className="mt-3">
              <span className="text-2xl font-semibold tight">{plan.price}</span>
              <span className={first ? "text-white/75" : "text-slate"}> a month, in total</span>
            </p>
            <p className={cn("mt-4 text-pretty", first ? "text-white/80" : "text-slate")}>
              {lines[plan.key]?.who}
            </p>
            <ul className="mt-6 mb-8 grid gap-2.5 text-[0.9375rem]">
              {[lines[plan.key]?.per, ...everywhere].map((line) => {
                return (
                  <li key={line} className="flex gap-2.5">
                    <Check
                      className={cn("mt-1 size-4 shrink-0", first ? "text-air" : "text-azure")}
                      strokeWidth={2.75}
                      aria-hidden
                    />
                    {line}
                  </li>
                );
              })}
            </ul>
            {first ? (
              <TrialButton look="white" className="mt-auto w-full" />
            ) : (
              <a href={appUrl("/signup")} className={cn(buttonClass("sky"), "mt-auto w-full")}>
                Choose {plan.name}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
