import { Skeleton } from "@zilfu/design/skeleton";
import { LinkIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import type { LinkPreview } from "../use-cases/use-link-preview";

/**
 * `self-stretch` and `shrink-0` are needed inside the InputGroup, where the card would
 * otherwise shrink. The fixed height keeps long texts from outgrowing the image.
 */
const SHELL =
  "mx-2.5 mb-1.5 flex h-20 shrink-0 self-stretch gap-3 overflow-hidden rounded-md border";

const THUMBNAIL = "h-full w-20 shrink-0";

export function LinkPreviewSkeleton() {
  return (
    <div className={SHELL}>
      <Skeleton className={cn(THUMBNAIL, "rounded-none")} />
      <div className="flex-1 space-y-2 self-center py-2 pr-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
    </div>
  );
}

/** The preview of the link, as the platforms will show it. */
export function LinkPreviewCard({ preview }: { preview: LinkPreview }) {
  const [imageBroken, setImageBroken] = useState(false);
  const showImage = preview.image !== null && !imageBroken;

  return (
    <div className={SHELL}>
      {showImage ? (
        <img
          src={preview.image ?? ""}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => {
            return setImageBroken(true);
          }}
          className={cn(THUMBNAIL, "object-cover")}
        />
      ) : (
        <div className={cn(THUMBNAIL, "flex items-center justify-center bg-muted")}>
          <LinkIcon className="size-4 text-muted-foreground" />
        </div>
      )}

      <div className="min-w-0 flex-1 self-center py-2 pr-3">
        {preview.site_name && (
          <p className="truncate text-xs text-muted-foreground">{preview.site_name}</p>
        )}
        <p className="truncate text-sm font-medium">{preview.title ?? preview.url}</p>
        {preview.description && (
          <p className="truncate text-xs text-muted-foreground">{preview.description}</p>
        )}
      </div>
    </div>
  );
}
