import { Button } from "@zilfu/design/button";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@zilfu/design/input-group";
import { ArrowUpIcon, LoaderCircleIcon, PaperclipIcon, SquareIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useMediaUpload } from "@/shared/hooks/use-media-upload";
import type { ChatMedia } from "../types";
import { ChatMediaTile } from "./chat-media-tile";

/** The same files the post composer takes, since these end up on a post. */
const ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/quicktime";

/** The server takes no more on one message. */
export const MAX_ATTACHMENTS = 10;

export function AssistantComposer({
  pending,
  onSend,
  onStop,
}: {
  pending: boolean;
  onSend: (content: string, media: ChatMedia[]) => void;
  onStop: () => void;
}) {
  const [content, setContent] = useState("");
  const { media, uploading, upload, remove, reset } = useMediaUpload();
  const input = useRef<HTMLInputElement>(null);

  const canSend = content.trim() !== "" && !pending && !uploading;

  const submit = () => {
    if (!canSend) {
      return;
    }

    onSend(
      content.trim(),
      media.map((item) => {
        return { url: item.url, type: item.type === "video" ? "video" : "image", name: item.name };
      }),
    );
    setContent("");
    reset();
  };

  const attach = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }

    if (media.length + files.length > MAX_ATTACHMENTS) {
      toast.error(`You can attach up to ${MAX_ATTACHMENTS} files to a message`);

      return;
    }

    try {
      await upload(files);
    } catch {
      toast.error("Couldn't upload that file", {
        description: "Check that it is an image or a video and try again.",
      });
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <InputGroup>
        {media.length > 0 && (
          <InputGroupAddon align="block-start">
            <ul className="flex flex-wrap gap-2">
              {media.map((item) => {
                return (
                  <li key={item.url} className="relative">
                    <ChatMediaTile url={item.url} type={item.type} name={item.name} />
                    <button
                      type="button"
                      aria-label={`Remove ${item.name ?? item.type}`}
                      className="absolute top-0.5 right-0.5 cursor-pointer rounded-full bg-black/60 p-0.5 text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => {
                        return remove(item.url);
                      }}
                    >
                      <XIcon className="size-3" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </InputGroupAddon>
        )}

        <InputGroupTextarea
          value={content}
          rows={1}
          maxLength={4000}
          aria-label="Message"
          placeholder="Ask for a post, a schedule or your numbers…"
          className="max-h-48 min-h-10 px-3 pt-2.5"
          onChange={(event) => {
            return setContent(event.target.value);
          }}
          onKeyDown={(event) => {
            // Enter sends, as in every chat; Shift+Enter is the new line.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
        />

        <InputGroupAddon align="block-end" className="justify-between">
          <input
            ref={input}
            type="file"
            hidden
            multiple
            accept={ACCEPT}
            onChange={(event) => {
              void attach(event.target.files);
              event.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="ghost"
            className="-ml-1 text-muted-foreground hover:text-foreground"
            disabled={uploading || media.length >= MAX_ATTACHMENTS}
            onClick={() => {
              return input.current?.click();
            }}
          >
            {uploading ? <LoaderCircleIcon className="animate-spin" /> : <PaperclipIcon />}
            {uploading ? "Uploading…" : "Attach"}
          </Button>

          {pending ? (
            <Button type="button" variant="outline" size="icon" aria-label="Stop" onClick={onStop}>
              <SquareIcon className="size-3 fill-current" />
            </Button>
          ) : (
            <Button type="submit" size="icon" aria-label="Send" disabled={!canSend}>
              <ArrowUpIcon className="size-4" />
            </Button>
          )}
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
