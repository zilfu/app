import { DocumentPreview } from "@/components/document-preview";
import { VideoPreview } from "@/components/video-preview";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { cn } from "@/shared/lib/utils";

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
      aria-label={name ?? `Attached ${type}`}
      className={cn("size-16 shrink-0 overflow-hidden rounded-md border bg-muted", className)}
    >
      {video ? (
        <VideoPreview src={url} />
      ) : type === "document" ? (
        <DocumentPreview name={name} />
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
