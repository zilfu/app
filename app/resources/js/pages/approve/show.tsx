import { Head, router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Input } from "@zilfu/design/input";
import { Label } from "@zilfu/design/label";
import { Textarea } from "@zilfu/design/textarea";
import {
  CheckIcon,
  FileTextIcon,
  LinkIcon,
  MessageCircleIcon,
  PlayIcon,
  SendIcon,
  TriangleAlertIcon,
  TypeIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ConnectShell } from "@/components/connect-shell";
import { PostPreview } from "@/features/approvals";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { formatDateParts, formatDay, formatShortDateTime, formatTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Post } from "@/shared/types";

type ClientReview = {
  id: number;
  /** Changes when the post is sent for approval again. */
  version: string;
  publish_now: boolean;
  scheduled_at: string | null;
  /** What clients asked for before. */
  feedback: { id: number; author_name: string; body: string }[];
  /** Only what a client may see of the post. */
  post: Post;
};

type Decision = "approve" | "request-changes";

/** How long the thanks stay on the page. */
const NOTICE_MS = 5000;

interface Props {
  /** Null when the link doesn't work. */
  token: string | null;
  organization_name: string | null;
  organization_logo: string | null;
  space_name: string | null;
  client_name: string | null;
  reviews: ClientReview[];
}

/**
 * The page a client opens to approve posts.
 *
 * They have no Zilfu login, so there is nothing here but the posts and the two decisions.
 */
export default function ApprovePage(props: Props) {
  if (props.token === null) {
    return (
      <ConnectShell title="Link not available">
        <Message
          icon={<LinkIcon className="size-6" />}
          title="This link doesn't work anymore"
          text="Ask the person who sent it to you for a new one."
        />
      </ConnectShell>
    );
  }

  return <Approvals {...props} token={props.token} />;
}

function Approvals({
  token,
  organization_name,
  organization_logo,
  space_name,
  client_name,
  reviews,
}: Props & { token: string }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [name, setName] = useState(client_name ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "done" | "error"; text: string } | null>(null);
  const [processing, setProcessing] = useState(false);
  /** What was decided since the page opened, so that the client sees what they did. */
  const [done, setDone] = useState<{ review: ClientReview; decision: Decision }[]>([]);
  const nameInput = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  /** A post leaves the list once it is decided on, and the next one takes its place. */
  const review: ClientReview | undefined =
    reviews.find(({ id }) => {
      return id === openId;
    }) ?? reviews[0];

  // The page may be scrolled down to the end of the post before.
  useEffect(() => {
    top.current?.scrollIntoView?.({ block: "end" });
  }, [review?.version]);

  useEffect(() => {
    if (notice?.tone !== "done") {
      return;
    }

    const timer = setTimeout(() => {
      return setNotice(null);
    }, NOTICE_MS);

    return () => {
      return clearTimeout(timer);
    };
  }, [notice]);

  // On a phone, the field only appears with the error.
  useEffect(() => {
    if (nameError !== null) {
      nameInput.current?.focus();
    }
  }, [nameError]);

  const decide = (target: ClientReview, decision: Decision, comment: string) => {
    setNotice(null);

    if (name.trim() === "") {
      setNameError("Enter your name first.");
      nameInput.current?.focus();

      return;
    }

    setNameError(null);
    router.post(
      `/approve/${token}/reviews/${target.id}/${decision}`,
      { name, version: target.version, comment },
      {
        preserveScroll: true,
        preserveState: true,
        onStart: () => {
          return setProcessing(true);
        },
        onFinish: () => {
          return setProcessing(false);
        },
        onError: (errors) => {
          setNameError(errors.name ?? null);

          if (errors.name === undefined) {
            setNotice({ tone: "error", text: Object.values(errors).join(" ") });
          }
        },
        onSuccess: () => {
          setDone([{ review: target, decision }, ...done]);
          setNotice({
            tone: "done",
            text:
              decision === "approve"
                ? "Approved. Thank you!"
                : "Sent. The post comes back here once it is changed.",
          });
        },
      },
    );
  };

  const noticeLine = notice && (
    <p
      role={notice.tone === "error" ? "alert" : "status"}
      className="flex w-fit max-w-full animate-in items-center gap-2.5 rounded-full border bg-card py-2 pr-4 pl-2.5 text-sm font-medium shadow-lg duration-300 fade-in-0 zoom-in-95 motion-reduce:animate-none"
    >
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full text-white",
          notice.tone === "error" ? "bg-destructive" : "bg-emerald-600",
        )}
      >
        {notice.tone === "error" ? (
          <TriangleAlertIcon className="size-3.5" />
        ) : (
          <CheckIcon className="size-3.5" />
        )}
      </span>
      {notice.text}
    </p>
  );

  return (
    <>
      <Head title={`Approve posts for ${space_name} — Zilfu`}>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh lg:flex-row">
        <aside className="flex shrink-0 flex-col gap-4 border-b border-sidebar-border bg-sidebar p-4 lg:w-76 lg:gap-7 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:px-3">
          <Brand
            space={space_name ?? ""}
            organization={organization_name}
            logo={organization_logo}
          />
          {review && (
            <PostList
              reviews={reviews}
              open={review}
              onOpen={(id) => {
                setNotice(null);
                setOpenId(id);
              }}
            />
          )}
          <DoneList items={done} />
          <p className="mt-auto hidden items-center gap-1.5 px-2 text-xs text-muted-foreground lg:flex">
            <img src="/apple-touch-icon.png" alt="" className="size-4 rounded" />
            Secured by Zilfu
          </p>
        </aside>

        <main className="min-w-0 flex-1 lg:overflow-y-auto">
          <div ref={top} />
          <div className="relative flex flex-col justify-center px-4 py-5 lg:min-h-full lg:px-6 lg:py-14">
            {noticeLine && (
              <div className="pointer-events-none fixed inset-x-0 top-3 z-20 flex justify-center px-4 lg:absolute">
                {noticeLine}
              </div>
            )}
            {review ? (
              <div
                key={review.version}
                className="flex animate-in flex-col gap-6 duration-300 fade-in-0 slide-in-from-bottom-3 motion-reduce:animate-none"
              >
                <PostPreview post={review.post} />
                <Feedback items={review.feedback} />
              </div>
            ) : (
              <div className="py-24">
                <Message
                  icon={<CheckIcon className="size-6 text-emerald-600" />}
                  title={done.length > 0 ? "All done" : "Nothing to approve"}
                  text="Keep this link. New posts show up here when they need your approval."
                />
              </div>
            )}
          </div>
        </main>

        {review && (
          <aside className="sticky bottom-0 flex shrink-0 flex-col gap-4 border-t bg-card p-4 lg:static lg:w-88 lg:gap-6 lg:overflow-y-auto lg:border-t-0 lg:border-l lg:p-6">
            <PublishingTime review={review} />

            {/* A phone keeps its room for the post until the name is needed. */}
            <div className={cn("flex flex-col gap-2", nameError === null && "max-lg:hidden")}>
              <Label htmlFor="client-name">Your name</Label>
              <Input
                ref={nameInput}
                id="client-name"
                autoComplete="name"
                maxLength={100}
                value={name}
                aria-invalid={nameError !== null}
                aria-describedby={nameError ? "client-name-error" : undefined}
                onChange={(event) => {
                  return setName(event.target.value);
                }}
              />
              {nameError && (
                <p id="client-name-error" className="text-sm text-destructive">
                  {nameError}
                </p>
              )}
            </div>

            <DecisionForm
              key={review.version}
              publishNow={review.publish_now}
              disabled={processing}
              onDecide={(decision, comment) => {
                return decide(review, decision, comment);
              }}
            />
          </aside>
        )}
      </div>
    </>
  );
}

function Brand({
  space,
  organization,
  logo,
}: {
  space: string;
  organization: string | null;
  logo: string | null;
}) {
  return (
    <div className="flex items-center gap-2.5 lg:px-1">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-sidebar-accent text-sm font-semibold"
      >
        {logo ? (
          <img src={logo} alt="" className="size-full object-cover" />
        ) : (
          space.charAt(0).toUpperCase()
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        {organization && organization !== space && (
          <span className="truncate eyebrow text-muted-foreground">{organization}</span>
        )}
        <span className="truncate text-sm leading-5 font-semibold">{space}</span>
      </span>
    </div>
  );
}

/** The posts that wait: a column, or a row to swipe on a phone. */
function PostList({
  reviews,
  open,
  onOpen,
}: {
  reviews: ClientReview[];
  open: ClientReview;
  onOpen: (id: number) => void;
}) {
  return (
    <nav aria-labelledby="waiting">
      <h1 id="waiting" className="px-2 pb-2 eyebrow text-muted-foreground max-lg:px-0">
        {reviews.length === 1 ? "1 post to approve" : `${reviews.length} posts to approve`}
      </h1>
      <ul className="-mx-4 no-scrollbar flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
        {reviews.map((review) => {
          const selected = review.id === open.id;

          return (
            <li key={review.id} className="max-lg:w-64 max-lg:shrink-0">
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => {
                  return onOpen(review.id);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left transition-colors outline-none focus-visible:shadow-[var(--focus-in)]",
                  selected ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50",
                )}
              >
                <Thumbnail post={review.post} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">
                    {review.post.content?.trim() || "No text"}
                  </span>
                  <span className="truncate text-[0.8125rem] text-muted-foreground">
                    {platformNetworkName(review.post.account?.social ?? "")}
                    {review.publish_now || !review.scheduled_at
                      ? ", right away"
                      : `, ${formatShortDateTime(review.scheduled_at)}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function DoneList({ items }: { items: { review: ClientReview; decision: Decision }[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="done" className="max-lg:hidden">
      <h2 id="done" className="px-2 pb-2 eyebrow text-muted-foreground">
        Done
      </h2>
      <ul className="flex flex-col gap-1">
        {items.map(({ review, decision }) => {
          return (
            <li key={review.version} className="flex items-center gap-3 p-2">
              <span className="shrink-0 opacity-50">
                <Thumbnail post={review.post} />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm text-muted-foreground">
                  {review.post.content?.trim() || "No text"}
                </span>
                <span
                  className={cn(
                    "flex items-center gap-1 text-[0.8125rem] font-medium",
                    decision === "approve"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-amber-700 dark:text-amber-400",
                  )}
                >
                  {decision === "approve" ? (
                    <CheckIcon className="size-3.5" />
                  ) : (
                    <MessageCircleIcon className="size-3.5" />
                  )}
                  {decision === "approve" ? "Approved" : "Changes asked"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Thumbnail({ post }: { post: Post }) {
  const imageUrl = useMediaImage();
  const media = post.media?.[0];

  if (media?.type === "image") {
    return (
      <img
        src={imageUrl(media.url, { width: 96 })}
        alt=""
        className="size-12 shrink-0 rounded-md object-cover"
      />
    );
  }

  const Icon =
    media?.type === "video" ? PlayIcon : media?.type === "document" ? FileTextIcon : TypeIcon;

  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
      <Icon className="size-4.5" />
    </span>
  );
}

function PublishingTime({ review }: { review: ClientReview }) {
  const { publish_now, scheduled_at, post } = review;
  const network = platformNetworkName(post.account?.social ?? "");

  if (publish_now || !scheduled_at) {
    return (
      <div className="flex items-center gap-3.5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground lg:size-14">
          <SendIcon className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 className="text-sm font-medium lg:text-base">Goes out as soon as you approve it</h2>
          <p className="text-sm text-muted-foreground">{network}</p>
        </div>
      </div>
    );
  }

  const { month, day } = formatDateParts(scheduled_at);

  return (
    <div className="flex items-center gap-3.5">
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 flex-col overflow-hidden rounded-lg border text-center lg:size-14"
      >
        <span className="bg-primary py-0.5 text-[0.625rem] leading-3.5 font-semibold tracking-wide text-primary-foreground uppercase">
          {month}
        </span>
        <span className="flex flex-1 items-center justify-center text-lg leading-none font-semibold tabular-nums lg:text-xl">
          {day}
        </span>
      </span>
      <div className="flex min-w-0 flex-col">
        <h2 className="font-medium lg:text-lg">{formatDay(scheduled_at)}</h2>
        <p className="text-sm text-muted-foreground">
          {formatTime(scheduled_at)} on {network}
        </p>
      </div>
    </div>
  );
}

/** What clients asked for before. */
function Feedback({ items }: { items: ClientReview["feedback"] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="feedback" className="mx-auto flex w-full max-w-md flex-col gap-3">
      <h2 id="feedback" className="text-sm font-medium">
        You asked for
      </h2>
      <ul className="divide-y rounded-xl border bg-card">
        {items.map((item) => {
          return (
            <li key={item.id} className="px-4 py-3 text-sm">
              <p className="whitespace-pre-wrap">{item.body}</p>
              <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{item.author_name}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function DecisionForm({
  publishNow,
  disabled,
  onDecide,
}: {
  publishNow: boolean;
  disabled: boolean;
  onDecide: (decision: Decision, comment: string) => void;
}) {
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState("");

  if (!asking) {
    return (
      <div className="flex gap-2.5 max-lg:flex-row-reverse lg:flex-col">
        <Button
          size="lg"
          className="h-10 max-lg:flex-1"
          disabled={disabled}
          onClick={() => {
            return onDecide("approve", "");
          }}
        >
          <CheckIcon />
          {publishNow ? "Approve & publish" : "Approve"}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-10 max-lg:flex-1"
          disabled={disabled}
          onClick={() => {
            return setAsking(true);
          }}
        >
          Ask for changes
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Label htmlFor="changes">What should change?</Label>
      <Textarea
        id="changes"
        autoFocus
        rows={4}
        maxLength={5000}
        value={comment}
        onChange={(event) => {
          return setComment(event.target.value);
        }}
      />
      <div className="flex gap-2.5">
        <Button
          size="lg"
          variant="outline"
          className="h-10 flex-1"
          disabled={disabled}
          onClick={() => {
            return setAsking(false);
          }}
        >
          Cancel
        </Button>
        <Button
          size="lg"
          className="h-10 flex-1"
          disabled={disabled || comment.trim() === ""}
          onClick={() => {
            return onDecide("request-changes", comment);
          }}
        >
          Send
        </Button>
      </div>
    </div>
  );
}

function Message({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </span>
      <h1 className="mt-5 text-xl font-semibold tracking-tight text-balance">{title}</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-pretty text-muted-foreground">
        {text}
      </p>
    </div>
  );
}
