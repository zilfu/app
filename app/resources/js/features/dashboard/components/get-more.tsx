import { Link, usePage } from "@inertiajs/react";
import { useSidebar } from "@zilfu/design/sidebar";
import { BookOpenIcon, CompassIcon, LinkIcon, PlusIcon, StarIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { AssistantLogo } from "@/components/assistant-logo";
import { useInitials } from "@/shared/hooks/use-initials";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { useProductTour } from "@/shared/hooks/use-product-tour";
import { FEEDBACK_URL } from "@/shared/lib/feedback";
import { cn } from "@/shared/lib/utils";
import { useRateApp } from "../use-cases/use-rate-app";

const ASSISTANTS = ["Claude", "ChatGPT", "Cursor"];
const STARS = [1, 2, 3, 4, 5];

/** The design system's card, on elements that have to be a link or a button themselves. */
const CARD =
  "flex min-w-0 flex-col items-start rounded-lg bg-card p-3.5 text-left text-sm text-card-foreground shadow-xs ring-1 ring-foreground/10 md:p-4";

/** For the cards that are one link or button from edge to edge. */
const PRESSABLE =
  "w-full cursor-pointer outline-none transition-colors hover:bg-[color-mix(in_oklch,var(--card),var(--foreground)_3%)] focus-visible:ring-3 focus-visible:ring-ring/50";

const DISC =
  "flex size-7 shrink-0 items-center justify-center rounded-full bg-card text-xs font-medium ring-1 ring-foreground/10";

const HINT = "text-xs leading-5 text-muted-foreground md:text-[0.8125rem]";

function Content({ visual, title, hint }: { visual: ReactNode; title: string; hint: ReactNode }) {
  return (
    <>
      <span className="flex h-7 max-w-full items-center">{visual}</span>
      <span className="mt-4 font-medium">{title}</span>
      {typeof hint === "string" ? <span className={HINT}>{hint}</span> : hint}
    </>
  );
}

function LinkCard({ href, ...content }: { href: string } & Parameters<typeof Content>[0]) {
  return (
    <Link href={href} className={cn(CARD, PRESSABLE)}>
      <Content {...content} />
    </Link>
  );
}

/** How everything fits together: the tour, or the guide where the tour doesn't run. */
function LearnCard() {
  const { isMobile } = useSidebar();
  const { start } = useProductTour();

  if (isMobile) {
    return (
      <a
        href="https://zilfu.app/docs/getting-started"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(CARD, PRESSABLE)}
      >
        <Content
          visual={
            <span className={DISC}>
              <BookOpenIcon className="size-3.5" />
            </span>
          }
          title="Read the quick guide"
          hint="See how it fits together"
        />
      </a>
    );
  }

  return (
    <button type="button" onClick={start} className={cn(CARD, PRESSABLE)}>
      <Content
        visual={
          <span className={DISC}>
            <CompassIcon className="size-3.5" />
          </span>
        }
        title="Take the tour"
        hint="See how it fits together"
      />
    </button>
  );
}

/**
 * The link shows whatever the rating was: asking only happy people for a public
 * review is against the rules of the sites that collect them.
 */
function RatingCard({ rating, reviewUrl }: { rating: number | null; reviewUrl: string | null }) {
  const { stars, rate } = useRateApp(rating);
  const [hovered, setHovered] = useState<number | null>(null);
  const lit = hovered ?? stars ?? 0;

  return (
    <div className={CARD}>
      <Content
        visual={
          <span
            role="group"
            aria-label="Rate Zilfu"
            className="-ml-1 flex"
            onMouseLeave={() => {
              return setHovered(null);
            }}
          >
            {STARS.map((star) => {
              return (
                <button
                  key={star}
                  type="button"
                  aria-label={star === 1 ? "1 star" : `${star} stars`}
                  aria-pressed={star === stars}
                  className={cn(
                    "cursor-pointer rounded-sm p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    star <= lit ? "text-amber-400" : "text-muted-foreground/50",
                  )}
                  onMouseEnter={() => {
                    return setHovered(star);
                  }}
                  onClick={() => {
                    return rate(star);
                  }}
                >
                  <StarIcon className={cn("size-5", star <= lit && "fill-current")} />
                </button>
              );
            })}
          </span>
        }
        title="How is Zilfu so far?"
        hint={
          stars === null ? (
            "Rate it in one tap"
          ) : (
            <a
              href={reviewUrl ?? FEEDBACK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs leading-5 font-medium text-primary underline-offset-3 hover:underline md:text-[0.8125rem]"
            >
              {reviewUrl ? "Write a review" : "Tell us more"}
            </a>
          )
        }
      />
    </div>
  );
}

/**
 * Four small things worth trying, across the top of the dashboard. Each one is
 * left out for whoever could not use the page it leads to.
 */
export function GetMore({
  isNew,
  bioUrl,
  rating,
  reviewUrl,
}: {
  /** Nothing is connected yet, so it is too early to ask what they think. */
  isNew: boolean;
  bioUrl: string | null;
  rating: number | null;
  reviewUrl: string | null;
}) {
  const { auth, quota, self_hosted } = usePage().props;
  const { canEdit, canManageTeam } = usePermissions();
  const initials = useInitials(auth.user?.name ?? "");

  // The withdrawn Free plan has no team, and a server of your own has no plans.
  const isTeamIncluded = !self_hosted && (quota?.is_gifted || quota?.plan !== "free");

  return (
    <section
      aria-label="Get more out of Zilfu"
      className="grid grid-cols-2 gap-2.5 md:gap-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none"
    >
      <LinkCard
        href="/settings/ai-agents"
        visual={
          <span className="flex -space-x-1.5">
            {ASSISTANTS.map((name) => {
              return (
                <span key={name} className={DISC}>
                  <AssistantLogo name={name} className="size-3.5" />
                </span>
              );
            })}
          </span>
        }
        title="Plan posts with AI"
        hint="In Claude or ChatGPT"
      />
      {canEdit && (
        <LinkCard
          href="/bio"
          visual={
            <span className="flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-muted pr-2.5 pl-2 text-xs font-medium">
              <LinkIcon className="size-3 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {(bioUrl ?? "zilfu.app/u/you").replace(/^https?:\/\//, "")}
              </span>
            </span>
          }
          title={bioUrl ? "Your link page" : "Make your link page"}
          hint="One link for your bio"
        />
      )}
      {canManageTeam && (
        <LinkCard
          href="/settings/organization/team"
          visual={
            <>
              <span className={cn(DISC, "bg-muted text-muted-foreground ring-0")}>{initials}</span>
              <span className="ml-1 flex size-7 items-center justify-center rounded-full border-[1.5px] border-dashed border-foreground/25 text-muted-foreground">
                <PlusIcon className="size-3.5" />
              </span>
            </>
          }
          title="Invite a teammate"
          hint={isTeamIncluded ? "Free on every plan" : "Work on posts together"}
        />
      )}
      {/* A server of your own has nowhere to send a rating. */}
      {isNew || self_hosted ? <LearnCard /> : <RatingCard rating={rating} reviewUrl={reviewUrl} />}
    </section>
  );
}
