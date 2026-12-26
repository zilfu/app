import { Field, FieldLabel } from "@zilfu/design/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@zilfu/design/input-group";
import { ImageIcon, MessageSquarePlusIcon, RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { characterCountForSocial } from "@/shared/platforms/capabilities";
import type { Media } from "@/shared/types";
import type { LinkPreview } from "../use-cases/use-link-preview";
import { ComposerMedia, MediaIssueAlert, MediaWarningAlert } from "./composer-media";
import { LinkPreviewCard, LinkPreviewSkeleton } from "./link-preview-card";

/**
 * The text of the post, its media, and the preview of its first link.
 *
 * The link has no preview once there is media, because the platforms drop it too.
 */
export function ComposerContentField({
  label,
  value,
  onChange,
  placeholder = "What's on your mind?",
  rows = 4,
  autoFocus = false,
  readOnly = false,
  media,
  mediaIssues,
  mediaError,
  mediaWarnings,
  mediaWarning,
  onRemoveMedia,
  onReorderMedia,
  onAddMedia,
  uploading = false,
  linkPreview,
  mark,
  hint,
  social,
  limit,
  limitLabel,
  onAddComment,
  ariaLabel,
  header,
  onReset,
  grow = false,
}: {
  /** Left out when the version tabs name the field. */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  autoFocus?: boolean;
  readOnly?: boolean;
  media: Media[];
  /** The reason each file can't be published, by URL. */
  mediaIssues?: Record<string, string>;
  /** The error about a file, found before the post is submitted. */
  mediaError?: string;
  /** The reason some networks won't take a file, by URL. */
  mediaWarnings?: Record<string, string>;
  /** The same as a message. It doesn't prevent submitting the post. */
  mediaWarning?: string;
  onRemoveMedia?: (url: string) => void;
  onReorderMedia?: (from: number, to: number) => void;
  /** Left out when the post can't be edited. */
  onAddMedia?: () => void;
  uploading?: boolean;
  linkPreview?: { loading: boolean; preview: LinkPreview | null };
  /** The id of the error about this text. */
  mark?: string;
  hint?: string;
  social?: string;
  /** The lowest limit, and the network it belongs to. */
  limit?: number;
  limitLabel?: string;
  /** Starts a comment, while there is none. */
  onAddComment?: () => void;
  ariaLabel?: string;
  /** The version tabs, inside the field. */
  header?: ReactNode;
  /** Goes back to the shared version. */
  onReset?: () => void;
  /** Whether to fill the remaining height. */
  grow?: boolean;
}) {
  const characterCount = characterCountForSocial(value, social);
  const overLimit = limit !== undefined && characterCount > limit;

  return (
    <Field data-invalid={mark !== undefined} className={cn(grow && "flex-1")}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <InputGroup className={cn(grow && "flex-1")}>
        {header && (
          <InputGroupAddon align="block-start" className="gap-2 border-b pb-2">
            {header}
          </InputGroupAddon>
        )}
        <InputGroupTextarea
          value={value}
          onChange={(e) => {
            return onChange(e.target.value);
          }}
          placeholder={placeholder}
          rows={rows}
          className={cn(grow && "min-h-40 flex-1 resize-none")}
          readOnly={readOnly}
          autoFocus={autoFocus}
          aria-label={ariaLabel ?? (label ? undefined : "Main post")}
          aria-invalid={mark !== undefined}
          aria-describedby={mark}
        />
        {media.length === 0 && linkPreview?.loading && <LinkPreviewSkeleton />}
        {media.length === 0 && linkPreview?.preview && (
          <LinkPreviewCard preview={linkPreview.preview} />
        )}
        {media.length > 0 && (
          <InputGroupAddon align="block-end" className="cursor-default pt-3 pb-0">
            <ComposerMedia
              media={media}
              issues={mediaIssues}
              warnings={mediaWarnings}
              onRemove={onRemoveMedia}
              onReorder={onReorderMedia}
            />
          </InputGroupAddon>
        )}
        <InputGroupAddon align="block-end">
          {onAddMedia && (
            <InputGroupButton
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Add media"
              disabled={uploading}
              onClick={onAddMedia}
            >
              <ImageIcon />
              {uploading ? "Uploading…" : "Media"}
            </InputGroupButton>
          )}
          {onAddComment && (
            <InputGroupButton
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Add follow-up comment"
              onClick={onAddComment}
            >
              <MessageSquarePlusIcon />
              Comment
            </InputGroupButton>
          )}
          {onReset && (
            <InputGroupButton
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Reset to main post"
              title="Reset to main post"
              onClick={onReset}
            >
              <RotateCcwIcon />
              Reset
            </InputGroupButton>
          )}
          <InputGroupText
            className={cn(
              "ml-auto shrink-0 whitespace-nowrap tabular-nums",
              overLimit && "text-destructive",
            )}
            title={
              limitLabel
                ? `The tightest limit among the selected accounts: ${limitLabel}`
                : undefined
            }
          >
            {limit !== undefined
              ? `${characterCount} / ${limit}${limitLabel ? ` · ${limitLabel}` : ""}`
              : `${characterCount} characters`}
          </InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      {mediaError && <MediaIssueAlert issue={mediaError} />}
      {/* The error is more urgent, so don't show both. */}
      {!mediaError && mediaWarning && <MediaWarningAlert warning={mediaWarning} />}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </Field>
  );
}
