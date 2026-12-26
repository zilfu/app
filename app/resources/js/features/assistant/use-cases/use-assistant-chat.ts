import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { useCallback, useMemo } from "react";
import { xsrfToken } from "@/shared/lib/api";
import type { ChatMedia, ChatMessage } from "../types";

/** The most messages sent to the server, which refuses longer conversations. */
const MAX_SENT = 60;

/** A refused request, with its reason. */
export class AssistantRequestError extends Error {
  constructor(public status: number) {
    super(`The assistant request failed with status ${status}.`);
  }
}

/** Get the newest messages, starting with one from the user. */
export function recentMessages(messages: ChatMessage[]): ChatMessage[] {
  const recent = messages.slice(-MAX_SENT);

  const start = recent.findIndex((message) => {
    return message.role === "user";
  });

  return start > 0 ? recent.slice(start) : recent;
}

/**
 * The conversation, which only exists on this page.
 *
 * `useChat` sends all of it with each message, because the server doesn't store any.
 */
export function useAssistantChat() {
  const transport = useMemo(() => {
    return new DefaultChatTransport<ChatMessage>({
      api: "/assistant/messages",
      headers: () => {
        return {
          // JSON comes first, so an error isn't answered with a redirect.
          Accept: "application/json, text/event-stream",
          "X-Requested-With": "XMLHttpRequest",
          "X-XSRF-TOKEN": xsrfToken() ?? "",
        };
      },
      prepareSendMessagesRequest: ({ messages }) => {
        return { body: { messages: recentMessages(messages) } };
      },
      fetch: async (input, init) => {
        const response = await fetch(input, init);

        if (!response.ok) {
          throw new AssistantRequestError(response.status);
        }

        return response;
      },
    });
  }, []);

  const chat = useChat<ChatMessage>({
    transport,
    // Send the answer to a card right away.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  const { sendMessage, setMessages, stop, regenerate, addToolApprovalResponse } = chat;

  const send = useCallback(
    (text: string, media: ChatMedia[] = []) => {
      void sendMessage({ text, metadata: media.length > 0 ? { media } : undefined });
    },
    [sendMessage],
  );

  const decide = useCallback(
    (id: string, approved: boolean) => {
      void addToolApprovalResponse({ id, approved });
    },
    [addToolApprovalResponse],
  );

  const retry = useCallback(() => {
    void regenerate();
  }, [regenerate]);

  const reset = useCallback(() => {
    void stop();
    setMessages([]);
  }, [setMessages, stop]);

  return {
    messages: chat.messages,
    pending: chat.status === "submitted" || chat.status === "streaming",
    error: chat.error,
    send,
    decide,
    retry,
    stop,
    reset,
  };
}
