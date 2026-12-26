import { router, useForm } from "@inertiajs/react";
import { Avatar, AvatarFallback, AvatarImage } from "@zilfu/design/avatar";
import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { Textarea } from "@zilfu/design/textarea";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  EyeOffIcon,
  InboxIcon,
  Loader2Icon,
  RotateCcwIcon,
  SendIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { AccountAvatar } from "@/components/account-avatar";
import { formatDate, relativeTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { commentLimitForSocial, supportsScheduledComment } from "@/shared/platforms/capabilities";
import { COUNT_PROPS } from "../domain/reload";
import { INBOX_STATUS, REPLY_STATUS } from "../domain/status";
import { conversationTurns } from "../domain/turns";
import { useSocialNetwork } from "../hooks/use-social-meta";
import type { InboxComment, ThreadTurn } from "../types";
import { StatusBadge } from "./status-badge";

export function Conversation({
  comment,
  spaceId,
  canEdit,
  showStatus = false,
  draft = "",
  onDraftChange,
  onClose,
  onArchived,
}: {
  comment: InboxComment;
  spaceId: number;
  canEdit: boolean;
  showStatus?: boolean;
  draft?: string;
  onDraftChange?: (content: string) => void;
  onClose: () => void;
  onArchived?: (id: number) => void;
}) {
  const form = useForm({ content: draft });
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const socialName = useSocialNetwork(comment.account?.social);
  const archived = comment.status === INBOX_STATUS.Archived;

  const canReply =
    canEdit && !archived && !!comment.account && supportsScheduledComment(comment.account.social);

  const turns = conversationTurns(comment);

  const [retryingId, setRetryingId] = useState<number | null>(null);

  const retry = (replyId: number) => {
    // Only for display. The server prevents a double retry.
    if (retryingId !== null) {
      return;
    }

    setRetryingId(replyId);
    router.post(
      `/spaces/${spaceId}/inbox/replies/${replyId}/retry`,
      {},
      {
        preserveScroll: true,
        preserveState: true,
        // Not `comments`, because reloading it would drop the pages that were scrolled
        // to.
        only: ["selected", ...COUNT_PROPS],
        onFinish: () => {
          return setRetryingId(null);
        },
      },
    );
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.processing || form.data.content.trim() === "") {
      return;
    }

    form.post(`/spaces/${spaceId}/inbox/${comment.id}/reply`, {
      preserveScroll: true,
      preserveState: true,
      // Not `comments`, because reloading it would drop the pages that were scrolled to.
      only: ["selected", ...COUNT_PROPS],
      onSuccess: () => {
        form.reset("content");
        onDraftChange?.("");
      },
    });
  };

  const setContent = (content: string) => {
    form.setData("content", content);
    onDraftChange?.(content);
  };

  const setStatus = (status: number, onSuccess: () => void) => {
    return router.patch(
      `/spaces/${spaceId}/inbox/${comment.id}`,
      { status },
      {
        preserveScroll: true,
        preserveState: true,
        // Closing the conversation would cancel a deferred reload of `comments`, so
        // request it here.
        only: ["comments", ...COUNT_PROPS],
        reset: ["comments"],
        onSuccess,
      },
    );
  };

  const archive = () => {
    return setStatus(INBOX_STATUS.Archived, () => {
      onArchived?.(comment.id);
      onClose();
    });
  };

  const reopen = () => {
    return setStatus(INBOX_STATUS.Open, () => {});
  };

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3">
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label="Back to conversations"
          onClick={onClose}
        >
          <ArrowLeftIcon className="size-4" />
        </Button>

        <ConversationAccountAvatar account={comment.account} />

        <p className="min-w-0 flex-1 truncate text-sm font-medium">
          {comment.account ? `@${comment.account.handler}` : "This account is no longer connected"}
          {comment.account && socialName && (
            <span className="font-normal text-muted-foreground"> on {socialName}</span>
          )}
        </p>

        {showStatus && (
          <span className="shrink-0">
            <StatusBadge status={comment.status} />
          </span>
        )}

        {canEdit &&
          (archived ? (
            <Button variant="ghost" className="shrink-0" onClick={reopen}>
              <InboxIcon /> Reopen
            </Button>
          ) : (
            <Button variant="ghost" className="shrink-0" onClick={archive}>
              <EyeOffIcon /> Ignore
            </Button>
          ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <PostBlock post={comment.post} />
        <ol className="flex flex-col gap-2.5 p-4">
          {turns.map((turn) => {
            return (
              <LogEntry
                key={turn.key}
                turn={turn}
                account={comment.account}
                socialName={socialName}
                onRetry={canReply ? retry : undefined}
                retrying={turn.reply_id != null && turn.reply_id === retryingId}
              />
            );
          })}
        </ol>
      </div>

      {canReply && comment.account && (
        <Composer
          form={form}
          composerRef={composerRef}
          account={comment.account}
          socialName={socialName}
          onContentChange={setContent}
          onSubmit={submit}
        />
      )}
    </div>
  );
}

/** The post the comments belong to. */
function PostBlock({ post }: { post?: InboxComment["post"] }) {
  const media = post?.media;

  return (
    <div className="border-b bg-muted/40 px-4 py-4">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <p className="eyebrow text-muted-foreground">Your post</p>
        {post?.permalink && (
          <a
            href={post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            View post
            <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      {post?.preview ? (
        <div className="flex items-center gap-4 rounded-xl border bg-card p-3 shadow-sm">
          {media &&
            (media.type === "video" ? (
              <video
                src={media.url}
                muted
                playsInline
                preload="metadata"
                className="size-20 shrink-0 rounded-lg border object-cover"
              />
            ) : (
              <img
                src={media.url}
                alt={media.alt ?? ""}
                className="size-20 shrink-0 rounded-lg border object-cover"
              />
            ))}
          <p className="min-w-0 text-sm leading-relaxed whitespace-pre-wrap">{post.preview}</p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          This comment isn’t linked to a post in Zilfu.
        </p>
      )}
    </div>
  );
}

function ConversationAccountAvatar({ account }: { account?: InboxComment["account"] }) {
  return (
    <AccountAvatar social={account?.social} src={account?.avatar} name={account?.display_name} />
  );
}

function BylineDot() {
  return (
    <span aria-hidden="true" className="text-xs text-muted-foreground/40">
      ·
    </span>
  );
}

function LogEntry({
  turn,
  account,
  socialName,
  onRetry,
  retrying,
}: {
  turn: ThreadTurn;
  account?: InboxComment["account"];
  socialName?: string;
  onRetry?: (replyId: number) => void;
  retrying?: boolean;
}) {
  const outgoing = turn.direction === "outgoing";

  const pending =
    turn.source === "app" &&
    (turn.status === REPLY_STATUS.Draft || turn.status === REPLY_STATUS.Processing);

  const failed = turn.source === "app" && turn.status === REPLY_STATUS.Error;
  const replyId = turn.reply_id;

  // The public sees the account's name, not the team member's.
  const name = outgoing
    ? (account?.display_name ?? "Your account")
    : (turn.author_name ?? `@${turn.author_username ?? "unknown"}`);

  const avatar = outgoing ? account?.avatar : turn.author_avatar;

  // Hidden when it is the same as the name.
  const handle = outgoing ? account?.handler : turn.author_username;
  const showHandle = handle && handle !== name && `@${handle}` !== name;

  return (
    <li
      className={cn(
        "group/entry flex gap-3 rounded-xl border bg-card px-3.5 py-3",
        outgoing && "ml-8 border-primary/20 bg-muted/40",
        failed && "border-destructive/30 bg-destructive/5",
      )}
    >
      <Avatar className="size-7 shrink-0">
        {avatar && <AvatarImage src={avatar} />}
        <AvatarFallback className="text-2xs">{name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className="text-sm font-medium">{name}</span>
          {showHandle && (
            <>
              <BylineDot />
              <span className="text-xs text-muted-foreground">@{handle}</span>
            </>
          )}
          {!outgoing && turn.is_verified && (
            <Badge variant="secondary" className="px-1 py-0 text-2xs">
              Verified
            </Badge>
          )}
          <BylineDot />
          <time
            dateTime={turn.at ?? undefined}
            title={turn.at ? formatDate(turn.at) : undefined}
            className="text-xs text-muted-foreground tabular-nums"
          >
            {relativeTime(turn.at)}
          </time>
          {turn.permalink && (
            // Always visible on touch screens.
            <span className="flex items-baseline gap-x-1.5 transition-opacity md:opacity-0 md:group-focus-within/entry:opacity-100 md:group-hover/entry:opacity-100">
              <BylineDot />
              <a
                href={turn.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                View on {socialName ?? "platform"}
              </a>
            </span>
          )}
        </div>
        <p className="max-w-[68ch] text-sm whitespace-pre-wrap">{turn.content ?? "—"}</p>
        {pending && <p className="text-xs text-muted-foreground">Publishing…</p>}
        {failed && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p role="alert" className="text-xs font-medium text-destructive">
              Not published{turn.error ? ` — ${turn.error}` : ""}
            </p>
            {onRetry && replyId != null && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  return onRetry(replyId);
                }}
                disabled={retrying}
              >
                {retrying ? (
                  <>
                    <Loader2Icon className="animate-spin" />
                    Retrying…
                  </>
                ) : (
                  <>
                    <RotateCcwIcon />
                    Retry
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </div>

      {outgoing && (
        <Badge variant="secondary" className="shrink-0 self-start px-1.5 py-0 text-2xs font-medium">
          Your account
        </Badge>
      )}
    </li>
  );
}

/** The reply field, which looks like a published reply. */
function Composer({
  form,
  composerRef,
  account,
  socialName,
  onContentChange,
  onSubmit,
}: {
  form: ReturnType<typeof useForm<{ content: string }>>;
  composerRef: React.RefObject<HTMLTextAreaElement | null>;
  account: NonNullable<InboxComment["account"]>;
  socialName?: string;
  onContentChange: (content: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const limit = commentLimitForSocial(account.social);
  const remaining = limit - form.data.content.length;
  const platform = socialName ?? "the platform";

  return (
    <form onSubmit={onSubmit} className="shrink-0 border-t bg-muted/40 p-4">
      <div className="flex gap-3">
        <AccountAvatar
          social={account.social}
          src={account.avatar}
          name={account.display_name}
          size="sm"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <label
            htmlFor="inbox-reply"
            className="flex flex-wrap items-baseline gap-x-1 text-xs text-muted-foreground"
          >
            <span className="font-medium text-foreground">{account.display_name}</span>
            <span>
              replying publicly as @{account.handler} on {platform}
            </span>
          </label>
          <Textarea
            id="inbox-reply"
            ref={composerRef}
            value={form.data.content}
            onChange={(e) => {
              return onContentChange(e.target.value);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                onSubmit(e);
              }
            }}
            placeholder={`Write a public reply — anyone on ${platform} can see it`}
            rows={3}
            maxLength={limit}
            aria-invalid={Boolean(form.errors.content)}
            aria-describedby={form.errors.content ? "inbox-reply-error" : "inbox-reply-hint"}
            className="min-h-20 resize-y bg-background"
          />
          {form.errors.content && (
            <p id="inbox-reply-error" role="alert" className="text-xs text-destructive">
              {form.errors.content}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <span id="inbox-reply-hint" className="text-xs text-muted-foreground">
              {remaining <= limit * 0.2 ? (
                <span
                  className={cn("tabular-nums", remaining <= 0 && "font-medium text-destructive")}
                >
                  {remaining} characters left
                </span>
              ) : (
                <>
                  Press <kbd className="rounded border bg-muted px-1 font-sans text-2xs">⌘</kbd>
                  <kbd className="rounded border bg-muted px-1 font-sans text-2xs">↵</kbd> to reply
                </>
              )}
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={form.processing || form.data.content.trim() === ""}
            >
              {form.processing ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <SendIcon className="size-4" />
              )}
              Reply publicly
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
