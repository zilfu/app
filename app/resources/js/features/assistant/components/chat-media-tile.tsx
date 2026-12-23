import { VideoPreview } from "@/components/video-preview";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { cn } from "@/shared/lib/utils";

/** An attachment wherever the chat shows one: composer, message or post. */
export function ChatMediaTile({
  url,
  type,
  name,
  className,
}: {
  url: string;
  type: string;
  name?: string | null;
  className?: string;
}) {
  const image = useMediaImage();
  const video = type === "video";

  return (
    <div
      role="img"
      aria-label={name ?? (video ? "Attached video" : "Attached image")}
      className={cn("size-16 shrink-0 overflow-hidden rounded-md border bg-muted", className)}
    >
      {video ? (
        <VideoPreview src={url} />
      ) : (
        <img
          src={image(url, { width: 200 })}
          alt=""
          className="size-full object-cover"
          onError={(event) => {
            if (event.currentTarget.src !== url) {
              event.currentTarget.src = url;
            }
          }}
        />
      )}
    </div>
  );
}
