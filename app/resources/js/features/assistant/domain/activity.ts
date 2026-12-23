import { getToolName, isToolUIPart } from "ai";
import type { ChatMessage, PostToolInput } from "../types";

export type ToolPart = Extract<ChatMessage["parts"][number], { toolCallId: string }>;

const POST_TOOL = "create-posts-tool";

/** How the server starts the result of a tool that ran and refused. */
const TOOL_ERROR = "MCP tool error";

/**
 * Each tool in the person's words rather than its own name: while it runs, once
 * it has, and after "Couldn't" when it did not work.
 */
const TOOL_LABELS: Record<string, { doing: string; done: string; verb: string }> = {
  "list-spaces-tool": {
    doing: "Looking up your spaces",
    done: "Looked up your spaces",
    verb: "look up your spaces",
  },
  "list-accounts-tool": {
    doing: "Looking up your accounts",
    done: "Looked up your accounts",
    verb: "look up your accounts",
  },
  "list-slots-tool": {
    doing: "Checking your posting slots",
    done: "Checked your posting slots",
    verb: "check your posting slots",
  },
  "create-slots-tool": {
    doing: "Adding posting slots",
    done: "Added posting slots",
    verb: "add posting slots",
  },
  "delete-slot-tool": {
    doing: "Removing a posting slot",
    done: "Removed a posting slot",
    verb: "remove a posting slot",
  },
  "list-posts-tool": {
    doing: "Looking through your posts",
    done: "Looked through your posts",
    verb: "look through your posts",
  },
  "get-post-tool": { doing: "Opening a post", done: "Opened a post", verb: "open a post" },
  // Only a draft gets here once it has run: anything that goes out has a card.
  [POST_TOOL]: { doing: "Writing your post", done: "Saved a draft", verb: "create the post" },
  "list-account-analytics-tool": {
    doing: "Reading your analytics",
    done: "Read your analytics",
    verb: "read your analytics",
  },
  "get-account-analytics-tool": {
    doing: "Reading your analytics",
    done: "Read your analytics",
    verb: "read your analytics",
  },
  "list-account-posts-tool": {
    doing: "Reading how your posts performed",
    done: "Read how your posts performed",
    verb: "read how your posts performed",
  },
};

const FALLBACK = { doing: "Working", done: "Finished a step", verb: "finish a step" };

function label(part: ToolPart) {
  return TOOL_LABELS[getToolName(part)] ?? FALLBACK;
}

function running(part: ToolPart): boolean {
  return part.state === "input-streaming" || part.state === "input-available";
}

/** Whether a tool ran but refused, which the server reports as a normal result. */
function refused(part: ToolPart): boolean {
  return (
    part.state === "output-error" ||
    (part.state === "output-available" && String(part.output).startsWith(TOOL_ERROR))
  );
}

/** Whether this is a post that goes out, so it is shown as a card to confirm. */
function isOutgoingPost(part: ToolPart): boolean {
  if (getToolName(part) !== POST_TOOL || running(part)) {
    return false;
  }

  // Anything the person is asked to agree to is shown to them, whatever it holds.
  if (part.state === "approval-requested" || part.state === "approval-responded") {
    return true;
  }

  // A call that failed before it was whole has no post to show.
  const input = part.input as PostToolInput | undefined;

  return input?.is_draft !== true && Array.isArray(input?.items);
}

export type Block =
  | { kind: "text"; key: string; text: string }
  | { kind: "post"; key: string; part: ToolPart }
  | { kind: "steps"; key: string; parts: ToolPart[] };

/** A message as it is drawn, with the tools run back to back held together. */
export function messageBlocks(message: ChatMessage): Block[] {
  const blocks: Block[] = [];

  message.parts.forEach((part, index) => {
    if (part.type === "text") {
      if (part.text.trim() !== "") {
        blocks.push({ kind: "text", key: `text-${index}`, text: part.text });
      }

      return;
    }

    if (!isToolUIPart(part)) {
      return;
    }

    if (isOutgoingPost(part)) {
      blocks.push({ kind: "post", key: part.toolCallId, part });

      return;
    }

    const last = blocks.at(-1);

    if (last?.kind === "steps") {
      last.parts.push(part);
    } else {
      blocks.push({ kind: "steps", key: part.toolCallId, parts: [part] });
    }
  });

  return blocks;
}

function unique(labels: string[]): string[] {
  return [...new Set(labels)];
}

/** What a run of tools came to. A tool still running is in neither list. */
export function describeSteps(
  parts: ToolPart[],
  settled: boolean,
): { done: string[]; problems: string[] } {
  return {
    done: unique(
      parts
        .filter((part) => {
          return part.state === "output-available" && !refused(part);
        })
        .map((part) => {
          return label(part).done;
        }),
    ),
    problems: unique(
      parts.flatMap((part) => {
        if (refused(part)) {
          return [`Couldn't ${label(part).verb}`];
        }

        return settled && running(part) ? [`${label(part).doing} was interrupted`] : [];
      }),
    ),
  };
}

/**
 * What the assistant is doing right now, or null while its answer is being
 * written or a post is waiting, since those already show it.
 */
export function currentActivity(messages: ChatMessage[]): string | null {
  const message = messages.at(-1);

  if (message?.role !== "assistant") {
    return "Thinking";
  }

  const part = message.parts.at(-1);

  if (part?.type === "text" && part.text.trim() !== "") {
    return null;
  }

  if (part && isToolUIPart(part)) {
    if (part.state === "approval-requested" || part.state === "approval-responded") {
      return null;
    }

    if (running(part)) {
      return label(part).doing;
    }
  }

  return "Thinking";
}

/** Whether the conversation stopped before the assistant had its say. */
export function endedEarly(messages: ChatMessage[]): boolean {
  const message = messages.at(-1);

  if (!message) {
    return false;
  }

  if (message.role === "user") {
    return true;
  }

  const last = messageBlocks(message).at(-1);

  return last === undefined || last.kind === "steps";
}

/**
 * Whether asking again is safe. It runs the whole answer over, so not once a
 * tool may have changed something: that could be done twice.
 */
export function canRetry(messages: ChatMessage[]): boolean {
  const message = messages.at(-1);

  if (!message) {
    return false;
  }

  return (
    message.role === "user" ||
    message.parts.every((part) => {
      return !isToolUIPart(part) || /^(list|get)-/.test(getToolName(part));
    })
  );
}

export type PostStage =
  | { stage: "asking" }
  | { stage: "sending" }
  | { stage: "done"; text: string }
  | { stage: "cancelled" }
  | { stage: "failed"; text: string }
  | { stage: "unknown" };

/**
 * Where a post that goes out has got to. `open` is whether the person can still
 * answer it, and `settled` whether nothing more is coming back about it.
 */
export function postStage(part: ToolPart, open: boolean, settled: boolean): PostStage {
  if (part.state === "approval-requested") {
    return open ? { stage: "asking" } : { stage: "cancelled" };
  }

  if (part.state === "output-denied") {
    return { stage: "cancelled" };
  }

  if (part.state === "output-error") {
    return { stage: "failed", text: "" };
  }

  if (part.state !== "output-available") {
    // Confirmed, but the answer never came back: it may or may not exist.
    return settled ? { stage: "unknown" } : { stage: "sending" };
  }

  if (refused(part)) {
    return {
      stage: "failed",
      text: String(part.output)
        .slice(TOOL_ERROR.length)
        .replace(/^[:.]\s*/, ""),
    };
  }

  const statuses = createdStatuses(part.output);

  if (statuses.length === 0) {
    return { stage: "unknown" };
  }

  if (statuses.includes("PendingApproval")) {
    return { stage: "done", text: "Sent for approval" };
  }

  return {
    stage: "done",
    text: (part.input as PostToolInput).at === undefined ? "Publishing now" : "Scheduled",
  };
}

/** The status of every post the tool says it made. Empty when it does not say. */
function createdStatuses(output: unknown): string[] {
  try {
    const { data } = JSON.parse(String(output)) as { data?: { status?: string }[] };

    return Array.isArray(data)
      ? data.map((post) => {
          return String(post.status);
        })
      : [];
  } catch {
    return [];
  }
}
