import { getToolName, isToolUIPart } from "ai";
import type { ChatMessage, PostToolInput } from "../types";

export type ToolPart = Extract<ChatMessage["parts"][number], { toolCallId: string }>;

const POST_TOOL = "create-posts-tool";

/** How the server's answer starts when a tool refuses. */
const TOOL_ERROR = "MCP tool error";

/**
 * The label of each tool: while it runs, once it is done, and after "Couldn't" when it
 * failed.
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
  // Only drafts are shown here, because other posts have a card.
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

/** Determine if the tool refused, which the server reports as a normal result. */
function refused(part: ToolPart): boolean {
  return (
    part.state === "output-error" ||
    (part.state === "output-available" && String(part.output).startsWith(TOOL_ERROR))
  );
}

/** Determine if the post will be published, and needs to be confirmed. */
function isOutgoingPost(part: ToolPart): boolean {
  if (getToolName(part) !== POST_TOOL || running(part)) {
    return false;
  }

  if (part.state === "approval-requested" || part.state === "approval-responded") {
    return true;
  }

  // A call that failed early has no post.
  const input = part.input as PostToolInput | undefined;

  return input?.is_draft !== true && Array.isArray(input?.items);
}

export type Block =
  | { kind: "text"; key: string; text: string }
  | { kind: "post"; key: string; part: ToolPart }
  | { kind: "steps"; key: string; parts: ToolPart[] };

/** Split a message into blocks, with consecutive tools grouped together. */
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

/** Describe a group of tools, without the ones that still run. */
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

/** Get what the assistant is doing, or null when the page already shows it. */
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

/** Determine if the conversation stopped without an answer. */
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
 * Determine if the answer can be requested again.
 *
 * Not once a tool may have changed something, because it would run twice.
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
 * Get the stage of a post.
 *
 * `open` is whether the user can still answer, and `settled` whether nothing more will
 * arrive.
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
    // Without an answer, we don't know whether the post exists.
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

/** Get the status of each post the tool created. */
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
