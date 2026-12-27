import { Link, usePage } from "@inertiajs/react";
import { useSidebar } from "@zilfu/design/sidebar";
import { CompassIcon, LinkIcon, PlusIcon, StarIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { AssistantLogo } from "@/components/assistant-logo";
import { useInitials } from "@/shared/hooks/use-initials";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { useProductTour } from "@/shared/hooks/use-product-tour";
import { FEEDBACK_URL } from "@/shared/lib/feedback";
import { cn } from "@/shared/lib/utils";
import { useConnectableSocials } from "@/shared/platforms/use-connectable-socials";
import { useRateApp } from "../use-cases/use-rate-app";

const ASSISTANTS = ["Claude", "ChatGPT", "Cursor"];
const STARS = [1, 2, 3, 4, 5];

/** The design system's card, for links and buttons. */
const CARD =
  "flex min-w-0 flex-col items-start rounded-lg bg-card p-3.5 text-left text-sm text-card-foreground shadow-xs ring-1 ring-foreground/10 md:p-4";

/** For cards that are a single link or button. */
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

/** Opens the page to connect an account, which is the first thing to do. */
function ConnectCard() {
  const socials = useConnectableSocials().slice(0, 3);

  return (
    <LinkCard
      href="/settings/accounts"
      visual={
        socials.length === 0 ? (
          <span className={DISC}>
            <PlusIcon className="size-3.5" />
          </span>
        ) : (
          <span className="flex -space-x-1.5">
            {socials.map((social) => {
              return (
                <span key={social.id} className={DISC}>
                  <social.icon className={cn("size-3.5", social.color)} />
                </span>
              );
            })}
          </span>
        )
      }
      title="Connect an account"
      hint="Takes under a minute"
    />
  );
}

/** Starts the tour. */
function TourCard() {
  const { start } = useProductTour();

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
 * The link is shown for every rating, because review sites don't allow asking only happy
 * users.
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

/** A few things to try, limited to what the user can open. */
export function GetMore({
  isNew,
  bioUrl,
  rating,
  reviewUrl,
}: {
  /** Without an account, it is too early to ask for a rating. */
  isNew: boolean;
  bioUrl: string | null;
  rating: number | null;
  reviewUrl: string | null;
}) {
  const { auth, quota, self_hosted } = usePage().props;
  const { canEdit, canManageAccounts, canManageTeam } = usePermissions();
  const { isMobile } = useSidebar();
  const initials = useInitials(auth.user?.name ?? "");

  // The legacy Free plan has no team, and a self-hosted server has no plans.
  const isTeamIncluded = !self_hosted && (quota?.is_gifted || quota?.plan !== "free");

  return (
    <section
      aria-label="Get more out of Zilfu"
      // On phones, a card without a neighbor takes the whole row.
      className="grid grid-cols-2 gap-2.5 md:gap-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none max-md:[&>:last-child:nth-child(odd)]:col-span-2"
    >
      {/* Wider screens show the sidebar, which has a button for it. */}
      {isMobile && isNew && canManageAccounts && <ConnectCard />}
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
      {/* A self-hosted server has nowhere to send the rating. */}
      {!isNew && !self_hosted ? (
        <RatingCard rating={rating} reviewUrl={reviewUrl} />
      ) : (
        // The tour doesn't run on phones.
        !isMobile && <TourCard />
      )}
    </section>
  );
}
