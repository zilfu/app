import type { UIMessage } from "ai";
import type { MediaType } from "@/shared/types";

export type ChatMedia = { url: string; type: MediaType; name: string | null };

/** The server turns the attached media into URLs for the assistant. */
export type ChatMessage = UIMessage<{ media?: ChatMedia[] }>;

/** The arguments of the post tool that the card shows. */
export type PostToolInput = {
  space_id?: number;
  /** In milliseconds. Without it, the post is published right away. */
  at?: number;
  /** A draft doesn't need to be confirmed. */
  is_draft?: boolean;
  items?: {
    account_id?: number;
    social?: string;
    main?: { content?: string; media?: { url: string; type: string }[] };
    children?: { content?: string; media?: { url: string; type: string }[] }[];
    /** The settings of a platform, such as who can see the post. */
    metadata?: Record<string, string | number | boolean | null>;
  }[];
};
