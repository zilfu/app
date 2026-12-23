import { Alert, AlertAction, AlertTitle } from "@zilfu/design/alert";
import { Button } from "@zilfu/design/button";
import { AlertTriangleIcon, BanIcon, CheckIcon, CopyIcon, RotateCcwIcon } from "lucide-react";
import { useClipboard } from "@/shared/hooks/use-clipboard";
import { cn } from "@/shared/lib/utils";
import type { Account } from "@/shared/types";
import {
  canRetry,
  currentActivity,
  endedEarly,
  messageBlocks,
  postStage,
} from "../domain/activity";
import type { ChatMessage, PostToolInput } from "../types";
import { AssistantSteps } from "./assistant-steps";
import { ChatMediaTile } from "./chat-media-tile";
import { ConfirmPostCard } from "./confirm-post-card";

/** What the chat needs to know to name the accounts and times on a post. */
type PostContext = { accounts: Account[]; timezone: string; spaceId: number | null };

function CopyAnswer({ text, latest }: { text: string; latest: boolean }) {
  const { copied, copy } = useClipboard();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={copied ? "Copied" : "Copy answer"}
      // Always there on the newest answer and on touch; on the others it waits
      // for the pointer, so a long chat is not a column of buttons.
      className={cn(
        "-mt-1 -ml-1.5 text-muted-foreground",
        !latest &&
          "transition-opacity md:opacity-0 md:group-hover/message:opacity-100 md:focus-visible:opacity-100",
      )}
      onClick={() => {
        return copy(text);
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </Button>
  );
}

function PersonMessage({ message }: { message: ChatMessage }) {
  const media = message.metadata?.media ?? [];

  return (
    <li className="flex flex-col items-end gap-2">
      {media.length > 0 && (
        <ul className="flex flex-wrap justify-end gap-2">
          {media.map((item) => {
            return (
              <li key={item.url}>
                <ChatMediaTile {...item} className="size-20" />
              </li>
            );
          })}
        </ul>
      )}
      {messageBlocks(message).map((block) => {
        return (
          block.kind === "text" && (
            <p
              key={block.key}
              className="max-w-[85%] rounded-xl bg-muted px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap"
            >
              {block.text}
            </p>
          )
        );
      })}
    </li>
  );
}

function AssistantAnswer({
  message,
  latest,
  pending,
  onDecide,
  ...context
}: PostContext & {
  message: ChatMessage;
  /** Whether this is the newest message: only there is a question still open. */
  latest: boolean;
  pending: boolean;
  onDecide: (id: string, approved: boolean) => void;
}) {
  const blocks = messageBlocks(message);
  const settled = !latest || !pending;

  const answer = blocks
    .flatMap((block) => {
      return block.kind === "text" ? [block.text] : [];
    })
    .join("\n\n");

  if (blocks.length === 0) {
    return null;
  }

  return (
    <li className="group/message flex flex-col items-start gap-3">
      {blocks.map((block) => {
        if (block.kind === "text") {
          return (
            <p
              key={block.key}
              className="max-w-full text-sm leading-relaxed break-words whitespace-pre-wrap"
            >
              {block.text}
            </p>
          );
        }

        if (block.kind === "steps") {
          return <AssistantSteps key={block.key} parts={block.parts} settled={settled} />;
        }

        const { part } = block;

        // A card further up belongs to a turn the conversation has left behind:
        // answering it would send nothing, so it is shown as what it became.
        const stage = postStage(part, latest, settled);

        if (stage.stage === "cancelled") {
          return (
            <p key={block.key} className="flex items-center gap-2 text-xs text-muted-foreground">
              <BanIcon aria-hidden className="size-3.5 shrink-0" />
              Cancelled, nothing was posted
            </p>
          );
        }

        return (
          <ConfirmPostCard
            key={block.key}
            {...context}
            input={part.input as PostToolInput}
            stage={stage}
            onDecide={(approved) => {
              if (part.state === "approval-requested") {
                onDecide(part.approval.id, approved);
              }
            }}
          />
        );
      })}

      {/* Nothing to take away from a message that ends on a card or a step. */}
      {settled && blocks.at(-1)?.kind === "text" && <CopyAnswer text={answer} latest={latest} />}
    </li>
  );
}

/** A request that failed, and the one thing that can be done about it. */
export type ChatFailure = { message: string; action: "retry" | "reset" };

export function AssistantMessages({
  messages,
  pending,
  failure,
  onDecide,
  onRetry,
  onReset,
  ...context
}: PostContext & {
  messages: ChatMessage[];
  pending: boolean;
  failure: ChatFailure | null;
  onDecide: (id: string, approved: boolean) => void;
  onRetry: () => void;
  onReset: () => void;
}) {
  const activity = pending ? currentActivity(messages) : null;
  const stopped = !pending && !failure && endedEarly(messages);
  const retryable = canRetry(messages);

  return (
    <div className="flex flex-col gap-6">
      {/* Read out once an answer is whole, not at every word of it. */}
      <ul aria-live="polite" aria-busy={pending} className="flex flex-col gap-6">
        {messages.map((message, index) => {
          return message.role === "user" ? (
            <PersonMessage key={message.id} message={message} />
          ) : (
            <AssistantAnswer
              key={message.id}
              {...context}
              message={message}
              latest={index === messages.length - 1}
              pending={pending}
              onDecide={onDecide}
            />
          );
        })}
      </ul>

      {activity && (
        <p
          role="status"
          className={cn(
            "text-sm text-muted-foreground",
            // Carries on from the steps above it, rather than starting anew.
            messages.at(-1)?.role === "assistant" && "-mt-3",
          )}
        >
          <span className="shimmer">{activity}…</span>
        </p>
      )}

      {stopped && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          The answer was stopped.
          {retryable && (
            <Button variant="ghost" size="sm" onClick={onRetry}>
              <RotateCcwIcon />
              Try again
            </Button>
          )}
        </div>
      )}

      {failure && (
        <Alert variant="destructive" className="has-data-[slot=alert-action]:pr-32">
          <AlertTriangleIcon />
          <AlertTitle>{failure.message}</AlertTitle>
          {failure.action === "reset" ? (
            <AlertAction>
              <Button variant="outline" size="sm" onClick={onReset}>
                Start a new chat
              </Button>
            </AlertAction>
          ) : (
            retryable && (
              <AlertAction>
                <Button variant="outline" size="sm" onClick={onRetry}>
                  <RotateCcwIcon />
                  Try again
                </Button>
              </AlertAction>
            )
          )}
        </Alert>
      )}
    </div>
  );
}
