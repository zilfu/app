import { Button } from "@zilfu/design/button";
import { ImagePlusIcon } from "lucide-react";
import { STORY_VIDEO_SECONDS } from "@/shared/lib/stories";
import type { Media } from "@/shared/types";
import { ComposerMedia, MediaIssueAlert, MediaWarningAlert } from "./composer-media";

/**
 * The file of a Story, in place of the text of a post, because a Story shows no text.
 *
 * Fills the height like the text does, so the settings below stay where they are.
 */
export function StoryContentField({
  media,
  mediaIssues,
  mediaError,
  mediaWarnings,
  mediaWarning,
  onRemoveMedia,
  onReorderMedia,
  onAddMedia,
  uploading = false,
}: {
  media: Media[];
  /** The reason each file can't be published, by URL. */
  mediaIssues?: Record<string, string>;
  mediaError?: string;
  mediaWarnings?: Record<string, string>;
  mediaWarning?: string;
  onRemoveMedia?: (url: string) => void;
  onReorderMedia?: (from: number, to: number) => void;
  /** Left out when the post can't be edited. */
  onAddMedia?: () => void;
  uploading?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      {media.length === 0 ? (
        <button
          type="button"
          aria-label="Add media"
          disabled={uploading || !onAddMedia}
          onClick={onAddMedia}
          className="flex min-h-64 w-full flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-6 text-center transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
        >
          <ImagePlusIcon className="size-6 text-muted-foreground" />
          <span className="text-sm font-medium">
            {uploading ? "Uploading…" : "Add an image or a video"}
          </span>
          <span className="text-xs text-muted-foreground">
            Vertical, 1080 × 1920 px. Videos up to {STORY_VIDEO_SECONDS} seconds.
          </span>
        </button>
      ) : (
        <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-4 rounded-lg border bg-muted/30 p-4">
          <ComposerMedia
            media={media}
            issues={mediaIssues}
            warnings={mediaWarnings}
            onRemove={onRemoveMedia}
            onReorder={onReorderMedia}
          />
          {onAddMedia && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={onAddMedia}
            >
              {uploading ? "Uploading…" : "Change file"}
            </Button>
          )}
        </div>
      )}
      {mediaError && <MediaIssueAlert issue={mediaError} />}
      {!mediaError && mediaWarning && <MediaWarningAlert warning={mediaWarning} />}
    </div>
  );
}
