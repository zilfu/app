import { expect, it } from "vitest";
import type { ChatMessage } from "../types";
import {
  canRetry,
  currentActivity,
  describeSteps,
  endedEarly,
  messageBlocks,
  postStage,
  type ToolPart,
} from "./activity";

function tool(name: string, state = "output-available", rest: object = {}): ToolPart {
  return {
    type: `tool-${name}`,
    toolCallId: `${name}-${state}`,
    state,
    input: {},
    output: "{}",
    ...rest,
  } as unknown as ToolPart;
}

function said(text: string): ChatMessage["parts"][number] {
  return { type: "text", text };
}

function answer(...parts: ChatMessage["parts"]): ChatMessage {
  return { id: "a", role: "assistant", parts };
}

const question: ChatMessage = { id: "q", role: "user", parts: [said("Hi")] };
const post = { items: [{ account_id: 1, main: { content: "Hello" } }] };

function outgoing(state: string, rest: object = {}): ToolPart {
  return tool("create-posts-tool", state, { input: post, approval: { id: "p" }, ...rest });
}

/** What the post tool returns for a post it made. */
function created(status: string) {
  return { output: JSON.stringify({ data: [{ id: 1, status }] }) };
}

it("holds tools run back to back together, across the steps between them", () => {
  const blocks = messageBlocks(
    answer(
      tool("list-accounts-tool"),
      { type: "step-start" },
      tool("list-posts-tool"),
      said("One moment"),
      tool("get-post-tool"),
    ),
  );

  expect(
    blocks.map((block) => {
      return block.kind === "steps" ? block.parts.length : block.kind;
    }),
  ).toEqual([2, "text", 1]);
});

it("shows a post that goes out as a card, and a draft as a step", () => {
  const kinds = (part: ToolPart) => {
    return messageBlocks(answer(part)).map((block) => {
      return block.kind;
    });
  };

  expect(kinds(outgoing("approval-requested"))).toEqual(["post"]);
  expect(kinds(outgoing("output-available"))).toEqual(["post"]);
  expect(kinds(outgoing("output-available", { input: { ...post, is_draft: true } }))).toEqual([
    "steps",
  ]);
  // Nothing to put on a card when the call failed before it was whole.
  expect(kinds(outgoing("output-error", { input: undefined }))).toEqual(["steps"]);
});

it("says each finished step once and names the ones that did not work", () => {
  const steps = [
    tool("list-account-posts-tool"),
    tool("list-account-posts-tool"),
    tool("list-slots-tool", "output-available", { output: "MCP tool error: No access." }),
    tool("list-accounts-tool", "input-available"),
  ];

  expect(describeSteps(steps, false)).toEqual({
    done: ["Read how your posts performed"],
    problems: ["Couldn't check your posting slots"],
  });
  expect(describeSteps(steps, true).problems).toContain("Looking up your accounts was interrupted");
});

it("names what is happening until the answer or a card shows it", () => {
  expect(currentActivity([question])).toBe("Thinking");
  expect(currentActivity([question, answer()])).toBe("Thinking");
  expect(currentActivity([question, answer(tool("list-posts-tool", "input-streaming"))])).toBe(
    "Looking through your posts",
  );
  expect(currentActivity([question, answer(tool("list-posts-tool"))])).toBe("Thinking");
  expect(currentActivity([question, answer(said("Here"))])).toBeNull();
  expect(currentActivity([question, answer(outgoing("approval-responded"))])).toBeNull();
});

it("knows an answer that never came from one that did", () => {
  expect(endedEarly([])).toBe(false);
  expect(endedEarly([question])).toBe(true);
  expect(endedEarly([question, answer(tool("list-posts-tool"))])).toBe(true);
  expect(endedEarly([question, answer(said("Here"))])).toBe(false);
  expect(endedEarly([question, answer(outgoing("approval-requested"))])).toBe(false);
});

it("never offers to run again what may have changed something", () => {
  expect(canRetry([question])).toBe(true);
  expect(canRetry([question, answer(tool("list-posts-tool"), tool("get-post-tool"))])).toBe(true);
  expect(canRetry([question, answer(tool("create-slots-tool"))])).toBe(false);
  expect(canRetry([question, answer(outgoing("approval-responded"))])).toBe(false);
});

it("follows a post from the question to what became of it", () => {
  expect(postStage(outgoing("approval-requested"), true, true).stage).toBe("asking");
  expect(postStage(outgoing("approval-requested"), false, true).stage).toBe("cancelled");
  expect(postStage(outgoing("approval-responded"), true, false).stage).toBe("sending");
  expect(postStage(outgoing("approval-responded"), true, true).stage).toBe("unknown");
  expect(postStage(outgoing("output-denied"), true, true).stage).toBe("cancelled");

  expect(postStage(outgoing("output-available", created("Scheduled")), true, true)).toEqual({
    stage: "done",
    text: "Publishing now",
  });
  expect(
    postStage(
      outgoing("output-available", { ...created("Scheduled"), input: { ...post, at: 1 } }),
      true,
      true,
    ),
  ).toEqual({ stage: "done", text: "Scheduled" });
  expect(postStage(outgoing("output-available", created("PendingApproval")), true, true)).toEqual({
    stage: "done",
    text: "Sent for approval",
  });
  expect(
    postStage(outgoing("output-available", { output: "MCP tool error: Too many." }), true, true),
  ).toEqual({ stage: "failed", text: "Too many." });
  // The server's note that it had already run this one says nothing of the result.
  expect(
    postStage(outgoing("output-available", { output: "Already carried out." }), true, true).stage,
  ).toBe("unknown");
});
