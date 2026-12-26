import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Card } from "@zilfu/design/card";
import { PlusIcon, SquarePenIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { formatShortDate } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { formatMetricValue } from "@/shared/platforms/metrics";
import { platformNetworkName } from "@/shared/platforms/registry";
import { useConnectableSocials } from "@/shared/platforms/use-connectable-socials";
import type { Account } from "@/shared/types";
import type { ResultFigure, Results, ResultsState } from "../types";
import { ResultsChart } from "./results-chart";

const CARD = "gap-0 rounded-lg p-4 md:px-5 md:pt-4.5 md:pb-3.5";
const FIGURES = "flex justify-between gap-4 sm:justify-start sm:gap-9";
const PLOT = "mt-4 h-40 w-full md:h-44";
const DATES = "flex justify-between border-t pt-2 text-xs text-muted-foreground";

/** How many dates sit under the chart. */
const DATE_COUNT = 5;

/** The figure that opens first: the first one with something in it. */
function openingFigure(figures: ResultFigure[]): ResultFigure | undefined {
  return (
    figures.find((figure) => {
      return figure.value > 0;
    }) ?? figures[0]
  );
}

function Chart({ figures }: { figures: ResultFigure[] }) {
  const [chosen, setChosen] = useState<string | null>(null);

  // Networks report different figures, so the chosen one can be gone after a
  // switch to another account.
  const figure =
    figures.find(({ key }) => {
      return key === chosen;
    }) ?? openingFigure(figures);

  if (!figure) {
    return null;
  }

  const { points } = figure;

  const dates = Array.from({ length: DATE_COUNT }, (_, index) => {
    return points[Math.round((index * (points.length - 1)) / (DATE_COUNT - 1))];
  }).filter(Boolean);

  return (
    <Card className={CARD}>
      <div role="group" aria-label="Figure on the chart" className={FIGURES}>
        {figures.map(({ key, label, value }) => {
          const isShown = key === figure.key;

          return (
            <button
              key={key}
              type="button"
              aria-pressed={isShown}
              title={value.toLocaleString()}
              onClick={() => {
                return setChosen(key);
              }}
              className={cn(
                "flex cursor-pointer flex-col rounded-sm text-left outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                isShown ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span className="text-[0.8125rem] leading-5">{label}</span>
              <span className="text-xl font-semibold tracking-tight tabular-nums md:text-2xl">
                {formatMetricValue(value)}
              </span>
            </button>
          );
        })}
      </div>
      <ResultsChart key={figure.key} figure={figure} className={PLOT} />
      <div className={DATES}>
        {dates.map(({ date }, index) => {
          return (
            <span key={date} className={cn(index % 2 === 1 && "hidden sm:inline")}>
              {formatShortDate(date)}
            </span>
          );
        })}
      </div>
    </Card>
  );
}

/** A quiet rise and fall, so the empty chart still reads as a chart. */
const GHOST_LINE =
  "M0 78C24 76 48 74 71 72S119 76 143 75S190 69 214 66S262 60 286 60S333 66 357 67S405 72 429 71S476 63 500 62S548 57 571 58S619 63 643 65S690 71 714 70S762 65 786 64S833 57 857 55S905 49 929 50S976 55 1000 58";

/** The chart's own shape in grey, with whatever there is to say over it. */
function Placeholder({ loading = false, children }: { loading?: boolean; children?: ReactNode }) {
  const bone = cn("rounded-sm bg-foreground/7", loading && "animate-pulse");

  return (
    <Card className={cn(CARD, "relative")} aria-busy={loading || undefined}>
      <div aria-hidden className={cn(FIGURES, "text-muted-foreground")}>
        {["Views", "Interactions", "Followers"].map((label) => {
          return (
            <span key={label} className="flex flex-col">
              <span className="text-[0.8125rem] leading-5">{label}</span>
              <span className={cn("my-1.75 h-4.5 w-14 md:w-16", bone)} />
            </span>
          );
        })}
      </div>
      <svg
        aria-hidden
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        className={cn(PLOT, "text-foreground", children && "h-48 md:h-44")}
      >
        <path d={`${GHOST_LINE}L1000 100L0 100Z`} className="fill-current opacity-[0.035]" />
        <path
          d={GHOST_LINE}
          fill="none"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          className="stroke-current opacity-[0.12]"
        />
      </svg>
      <div aria-hidden className={DATES}>
        {Array.from({ length: DATE_COUNT }, (_, index) => {
          return <span key={index} className={cn("my-1 h-2 w-9 md:w-11", bone)} />;
        })}
      </div>
      {children}
    </Card>
  );
}

/** A title, a line and at most one button, in the middle of the empty chart. */
function Message({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-4">
      {/* The glow clears the curve from behind the words. */}
      <div className="flex max-w-md flex-col items-center bg-[radial-gradient(closest-side,var(--card)_62%,transparent)] px-6 py-7 text-center md:px-14">
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        <p className="text-sm text-balance text-muted-foreground">{children}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}

/**
 * No account yet. The button turns the same card into the list of networks, so
 * connecting starts right here and comes back here.
 */
function NoAccount() {
  const [isPicking, setIsPicking] = useState(false);
  const { canManageAccounts } = usePermissions();
  const socials = useConnectableSocials();

  if (!canManageAccounts) {
    return (
      <Message title="See how your posts do">
        A workspace manager can connect an account for your team.
      </Message>
    );
  }

  if (!isPicking) {
    return (
      <Message
        title="See how your posts do"
        action={
          // The settings say why there is nothing to pick from.
          socials.length === 0 ? (
            <Button asChild>
              <Link href="/settings/accounts">
                <PlusIcon data-icon="inline-start" />
                Connect an account
              </Link>
            </Button>
          ) : (
            <Button
              onClick={() => {
                return setIsPicking(true);
              }}
            >
              <PlusIcon data-icon="inline-start" />
              Connect an account
            </Button>
          )
        }
      >
        Connect an account and your numbers show up here.
      </Message>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-card p-4">
      <h3 className="text-base font-semibold tracking-tight">Where do you post?</h3>
      <div className="mt-3 grid w-full max-w-136 grid-cols-2 gap-2 sm:mt-4 sm:grid-cols-4">
        {socials.map((social) => {
          return (
            <Button key={social.id} variant="outline" className="h-9 sm:h-10" asChild>
              <a href={`/oauth/redirect?social=${social.id}&redirect_to=/dashboard`}>
                <social.icon className={cn("size-4", social.color)} />
                {social.name}
              </a>
            </Button>
          );
        })}
      </div>
      <button
        type="button"
        className="mt-2 cursor-pointer rounded-sm text-[0.8125rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:mt-3"
        onClick={() => {
          return setIsPicking(false);
        }}
      >
        Not now
      </button>
    </div>
  );
}

/** An account with nothing to draw, and what would change that. */
function NoResults({
  state,
  account,
  onWrite,
}: {
  state: Exclude<ResultsState, "ready">;
  account: Account;
  onWrite?: () => void;
}) {
  const network = platformNetworkName(account.social);

  const write = (label: string) => {
    return onWrite ? (
      <Button onClick={onWrite}>
        <SquarePenIcon data-icon="inline-start" />
        {label}
      </Button>
    ) : undefined;
  };

  if (state === "never_published") {
    return (
      <Message title={`${network} is connected`} action={write("Write your first post")}>
        Your numbers show up here after your first post.
      </Message>
    );
  }

  if (state === "quiet") {
    return (
      <Message title="No posts in the last 30 days" action={write("Write a post")}>
        Your numbers show up here when you post again.
      </Message>
    );
  }

  if (state === "collecting") {
    return (
      <Message title="Your numbers are on the way">
        They show up here a few hours after a post goes out.
      </Message>
    );
  }

  return (
    <Message title="No numbers for this account">
      {network} doesn’t share them with Zilfu right now.
    </Message>
  );
}

/** The last 30 days of one account: up to three figures and the chart of one. */
export function ResultsSection({
  accounts,
  accountId,
  results,
  picker,
  onWrite,
}: {
  accounts: Account[];
  accountId: number | null;
  /** Undefined until the deferred prop lands, null without an account. */
  results: Results | null | undefined;
  /** Switches the account, once there is one. */
  picker?: ReactNode;
  /** Opens the composer, for whoever can write a post. */
  onWrite?: () => void;
}) {
  /**
   * Saving a post reloads the page's props, and the deferred one goes back to
   * undefined on the way. The numbers on screen are still right, so they stay
   * instead of blinking into a skeleton.
   */
  const [last, setLast] = useState({ accountId, results });

  if (results !== undefined && (last.results !== results || last.accountId !== accountId)) {
    setLast({ accountId, results });
  }

  const shown = results ?? (last.accountId === accountId ? last.results : undefined);

  const account = accounts.find(({ id }) => {
    return id === accountId;
  });

  return (
    <section>
      <div className="mb-3 flex h-8 items-center justify-between gap-3">
        <h2 className="text-base font-medium">Last 30 days</h2>
        {picker}
      </div>
      {!account ? (
        <Placeholder>
          <NoAccount />
        </Placeholder>
      ) : !shown ? (
        <Placeholder loading />
      ) : shown.state === "ready" ? (
        <Chart figures={shown.figures} />
      ) : (
        <Placeholder>
          <NoResults state={shown.state} account={account} onWrite={onWrite} />
        </Placeholder>
      )}
    </section>
  );
}
