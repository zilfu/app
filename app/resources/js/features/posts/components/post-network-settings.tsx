import { Alert, AlertDescription } from "@zilfu/design/alert";
import { Checkbox } from "@zilfu/design/checkbox";
import { Field, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { Label } from "@zilfu/design/label";
import { Select } from "@zilfu/design/select";
import { InfoIcon } from "lucide-react";
import { supportsStories } from "@/shared/lib/stories";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Account } from "@/shared/types";
import type { PostMetadata } from "../domain/post-composer";
import { PostFormatField } from "./post-format-field";

/** The title that LinkedIn shows on a PDF. */
export function DocumentTitleField({
  id,
  value,
  onChange,
  fallback,
  readOnly = false,
  mark,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** The title that is used when this one is empty. */
  fallback?: string | null;
  readOnly?: boolean;
  /** The id of the error about the title. */
  mark?: string;
}) {
  return (
    <Field data-invalid={mark !== undefined}>
      <FieldLabel htmlFor={id}>Document title</FieldLabel>
      <Input
        id={id}
        value={value}
        onChange={(e) => {
          return onChange(e.target.value);
        }}
        placeholder={fallback?.replace(/\.pdf$/i, "") || "Shown on the document on LinkedIn"}
        maxLength={100}
        readOnly={readOnly}
        aria-invalid={mark !== undefined}
        aria-describedby={mark}
      />
    </Field>
  );
}

/** The buttons of a Google Business Profile post. Mirrors PostFieldRules::CALLS_TO_ACTION. */
const CALL_TO_ACTION_OPTIONS = [
  { value: "none", label: "No button" },
  { value: "LEARN_MORE", label: "Learn more" },
  { value: "BOOK", label: "Book" },
  { value: "ORDER", label: "Order online" },
  { value: "SHOP", label: "Buy" },
  { value: "SIGN_UP", label: "Sign up" },
  { value: "CALL", label: "Call now" },
];

/** The settings of each platform, such as Pinterest's board or YouTube's title. */
export function NetworkSettings({
  account,
  meta,
  onPatch,
  onUpdate,
  boards,
  media,
  readOnly = false,
  disclosure,
  onDisclosureChange,
  topicTagMark,
  titleMark,
  linkMark,
  cancelsComment,
  sharedDocumentTitle,
}: {
  account: Account;
  meta: PostMetadata;
  onPatch: (patch: Partial<PostMetadata>) => void;
  onUpdate: (fn: (prev: PostMetadata) => PostMetadata) => void;
  boards: { id: string; name: string }[];
  media: { type: string; name?: string | null }[];
  readOnly?: boolean;
  disclosure: boolean;
  onDisclosureChange: (checked: boolean) => void;
  /** The id of the error about each setting. */
  topicTagMark?: string;
  titleMark?: string;
  linkMark?: string;
  /** Whether saving a Story cancels the follow-up comment that the post has. */
  cancelsComment?: boolean;
  /** The document title of the accounts that don't have their own. */
  sharedDocumentTitle?: string;
}) {
  if (supportsStories(account.social)) {
    // The details of a post that can't be edited show its format.
    return readOnly ? null : (
      <PostFormatField
        network={platformNetworkName(account.social)}
        postType={meta.post_type}
        onChange={(postType) => {
          return onPatch({ post_type: postType });
        }}
        cancelsComment={cancelsComment}
      />
    );
  }

  if (account.social === "threads") {
    return (
      <Field data-invalid={topicTagMark !== undefined}>
        <FieldLabel>Topic tag</FieldLabel>
        <Input
          value={meta.topic_tag}
          onChange={(e) => {
            return onPatch({ topic_tag: e.target.value });
          }}
          placeholder="e.g. Technology"
          readOnly={readOnly}
          aria-invalid={topicTagMark !== undefined}
          aria-describedby={topicTagMark}
        />
      </Field>
    );
  }

  if (account.social === "linkedin") {
    const document = media.find((m) => {
      return m.type === "document";
    });

    return document ? (
      <DocumentTitleField
        id={`linkedin-document-title-${account.id}`}
        value={meta.title}
        onChange={(title) => {
          return onPatch({ title });
        }}
        fallback={sharedDocumentTitle || document.name}
        readOnly={readOnly}
        mark={titleMark}
      />
    ) : null;
  }

  if (account.social === "pinterest") {
    const hasVideo = media.some((m) => {
      return m.type === "video";
    });

    const hasImage = media.some((m) => {
      return m.type === "image";
    });

    return (
      <>
        <Field>
          <FieldLabel>Board</FieldLabel>
          {boards.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No boards found. Create a board on Pinterest first.
            </p>
          ) : (
            <Select
              value={meta.board_id}
              onValueChange={(v) => {
                return onPatch({ board_id: v });
              }}
              disabled={readOnly}
              aria-label="Board"
              placeholder="Select a board"
              searchPlaceholder="Search boards…"
              className="w-full"
              options={boards.map((board) => {
                return { value: board.id, label: board.name };
              })}
            />
          )}
        </Field>
        <Field data-invalid={titleMark !== undefined}>
          <FieldLabel>Pin title</FieldLabel>
          <Input
            value={meta.title}
            onChange={(e) => {
              return onPatch({ title: e.target.value });
            }}
            placeholder="Optional title for your pin"
            maxLength={100}
            readOnly={readOnly}
            aria-invalid={titleMark !== undefined}
            aria-describedby={titleMark}
          />
        </Field>
        <Field data-invalid={linkMark !== undefined}>
          <FieldLabel>Link</FieldLabel>
          <Input
            value={meta.link}
            onChange={(e) => {
              return onPatch({ link: e.target.value });
            }}
            placeholder="https://example.com"
            readOnly={readOnly}
            aria-invalid={linkMark !== undefined}
            aria-describedby={linkMark}
          />
        </Field>
        {!readOnly && hasVideo && !hasImage && (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              Pinterest video pins require a cover image. Please attach an image alongside your
              video.
            </AlertDescription>
          </Alert>
        )}
      </>
    );
  }

  if (account.social === "tiktok") {
    const isPhotoPost =
      media.length > 0 &&
      media.every((m) => {
        return m.type === "image";
      });

    const privacyOptions = [
      { value: "PUBLIC_TO_EVERYONE", label: "Public" },
      { value: "MUTUAL_FOLLOW_FRIENDS", label: "Friends" },
      { value: "FOLLOWER_OF_CREATOR", label: "Followers" },
      ...(!meta.branded_content ? [{ value: "SELF_ONLY", label: "Private" }] : []),
    ];

    return (
      <>
        {isPhotoPost && (
          <Field data-invalid={titleMark !== undefined}>
            <FieldLabel htmlFor={`tiktok-photo-title-${account.id}`}>Photo title</FieldLabel>
            <Input
              id={`tiktok-photo-title-${account.id}`}
              value={meta.title}
              onChange={(e) => {
                return onPatch({ title: e.target.value });
              }}
              placeholder="Optional title for your photos"
              maxLength={90}
              readOnly={readOnly}
              aria-invalid={titleMark !== undefined}
              aria-describedby={titleMark}
            />
          </Field>
        )}
        <Field>
          <FieldLabel>Privacy level</FieldLabel>
          <Select
            value={meta.privacy_level}
            onValueChange={(v) => {
              return onPatch({ privacy_level: v });
            }}
            disabled={readOnly}
            aria-label="Privacy level"
            placeholder="Select privacy level"
            className="w-full"
            options={privacyOptions}
          />
        </Field>

        <Field>
          <FieldLabel>Interactions</FieldLabel>
          <div className="grid grid-cols-3 gap-2">
            <Label
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors",
                meta.allow_comments ? "border-primary bg-primary/5" : "border-input bg-transparent",
              )}
            >
              <Checkbox
                checked={meta.allow_comments}
                onCheckedChange={(v) => {
                  return onPatch({ allow_comments: !!v });
                }}
                disabled={readOnly}
              />
              <span className="text-sm font-medium">Allow comments</span>
            </Label>
            {!isPhotoPost && (
              <>
                <Label
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors",
                    meta.allow_duet ? "border-primary bg-primary/5" : "border-input bg-transparent",
                  )}
                >
                  <Checkbox
                    checked={meta.allow_duet}
                    onCheckedChange={(v) => {
                      return onPatch({ allow_duet: !!v });
                    }}
                    disabled={readOnly}
                  />
                  <span className="text-sm font-medium">Allow duet</span>
                </Label>
                <Label
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors",
                    meta.allow_stitch
                      ? "border-primary bg-primary/5"
                      : "border-input bg-transparent",
                  )}
                >
                  <Checkbox
                    checked={meta.allow_stitch}
                    onCheckedChange={(v) => {
                      return onPatch({ allow_stitch: !!v });
                    }}
                    disabled={readOnly}
                  />
                  <span className="text-sm font-medium">Allow stitch</span>
                </Label>
              </>
            )}
          </div>
        </Field>

        {!readOnly && (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              By posting, you agree to TikTok's{" "}
              <a
                href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Music Usage Confirmation
              </a>
            </AlertDescription>
          </Alert>
        )}

        <Field>
          <FieldLabel>Content disclosure</FieldLabel>
          <Label
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors",
              disclosure ? "border-primary bg-primary/5" : "border-input bg-transparent",
            )}
          >
            <Checkbox
              checked={disclosure}
              onCheckedChange={(v) => {
                return onDisclosureChange(!!v);
              }}
              disabled={readOnly}
            />
            <span className="text-sm font-medium">Disclose content</span>
          </Label>
          {disclosure && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Label
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors",
                  meta.brand_organic
                    ? "border-primary bg-primary/5"
                    : "border-input bg-transparent",
                )}
              >
                <Checkbox
                  checked={meta.brand_organic}
                  onCheckedChange={(v) => {
                    return onPatch({ brand_organic: !!v });
                  }}
                  disabled={readOnly}
                />
                <div className="flex min-w-0 flex-col items-start text-left">
                  <span className="text-sm font-medium">Your brand</span>
                  <span className="text-xs text-muted-foreground">Promotional content</span>
                </div>
              </Label>
              <Label
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors",
                  meta.branded_content
                    ? "border-primary bg-primary/5"
                    : "border-input bg-transparent",
                )}
              >
                <Checkbox
                  checked={meta.branded_content}
                  disabled={readOnly}
                  onCheckedChange={(v) => {
                    const checked = !!v;

                    onUpdate((p) => {
                      return {
                        ...p,
                        branded_content: checked,
                        ...(checked && p.privacy_level === "SELF_ONLY"
                          ? { privacy_level: "" }
                          : {}),
                      };
                    });
                  }}
                />
                <div className="flex min-w-0 flex-col items-start text-left">
                  <span className="text-sm font-medium">Branded content</span>
                  <span className="text-xs text-muted-foreground">Paid partnership</span>
                </div>
              </Label>
              {!readOnly && meta.branded_content && !meta.privacy_level && (
                <Alert className="col-span-2">
                  <InfoIcon />
                  <AlertDescription>
                    Branded content cannot be private. Pick a privacy level above, or TikTok will
                    reject the post.
                  </AlertDescription>
                </Alert>
              )}
              {!readOnly && meta.branded_content && (
                <Alert className="col-span-2">
                  <InfoIcon />
                  <AlertDescription>
                    By posting, you agree to TikTok's{" "}
                    <a
                      href="https://www.tiktok.com/legal/page/global/bc-policy/en"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      Branded Content Policy
                    </a>{" "}
                    and{" "}
                    <a
                      href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      Music Usage Confirmation
                    </a>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </Field>
      </>
    );
  }

  if (account.social === "youtube") {
    const hasVideo = media.some((m) => {
      return m.type === "video";
    });

    return (
      <>
        <Field data-invalid={titleMark !== undefined}>
          <FieldLabel>Video title</FieldLabel>
          <Input
            value={meta.title}
            onChange={(e) => {
              return onPatch({ title: e.target.value });
            }}
            placeholder="Required — shown under the video on YouTube"
            maxLength={100}
            readOnly={readOnly}
            aria-invalid={titleMark !== undefined}
            aria-describedby={titleMark}
          />
        </Field>
        <Field>
          <FieldLabel>Privacy</FieldLabel>
          <Select
            value={meta.privacy_status}
            onValueChange={(v) => {
              return onPatch({ privacy_status: v });
            }}
            disabled={readOnly}
            aria-label="Privacy"
            placeholder="Select privacy"
            className="w-full"
            options={[
              { value: "public", label: "Public" },
              { value: "unlisted", label: "Unlisted" },
              { value: "private", label: "Private" },
            ]}
          />
        </Field>
        <Field>
          <FieldLabel>Made for kids</FieldLabel>
          <Select
            value={meta.made_for_kids ? "yes" : "no"}
            onValueChange={(v) => {
              return onPatch({ made_for_kids: v === "yes" });
            }}
            disabled={readOnly}
            aria-label="Made for kids"
            className="w-full"
            options={[
              { value: "no", label: "No, it's not made for kids" },
              { value: "yes", label: "Yes, it's made for kids" },
            ]}
          />
          <p className="text-xs text-muted-foreground">
            YouTube requires this audience declaration on every upload.
          </p>
        </Field>
        {!readOnly && !hasVideo && (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              YouTube publishes video only. Attach a video, or remove this account from the post.
            </AlertDescription>
          </Alert>
        )}
        {/* YouTube takes a single video, which saving enforces too. */}
        {!readOnly && hasVideo && media.length > 1 && (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              YouTube takes one video and nothing else. Remove the other attachments, or remove this
              account from the post.
            </AlertDescription>
          </Alert>
        )}
      </>
    );
  }

  if (account.social === "google_business") {
    const hasVideo = media.some((m) => {
      return m.type === "video";
    });

    return (
      <>
        <Field>
          <FieldLabel>Button</FieldLabel>
          <Select
            value={meta.call_to_action || "none"}
            onValueChange={(v) => {
              // Without a button that opens it, Google has no place for the link.
              return onPatch(
                v === "none" || v === "CALL"
                  ? { call_to_action: v === "none" ? "" : v, link: "" }
                  : { call_to_action: v },
              );
            }}
            disabled={readOnly}
            aria-label="Button"
            className="w-full"
            options={CALL_TO_ACTION_OPTIONS}
          />
          {meta.call_to_action === "CALL" && (
            <p className="text-xs text-muted-foreground">
              Calls the phone number on your Business Profile.
            </p>
          )}
        </Field>
        {meta.call_to_action !== "" && meta.call_to_action !== "CALL" && (
          <Field data-invalid={linkMark !== undefined}>
            <FieldLabel htmlFor={`google-business-link-${account.id}`}>Button link</FieldLabel>
            <Input
              id={`google-business-link-${account.id}`}
              value={meta.link}
              onChange={(e) => {
                return onPatch({ link: e.target.value });
              }}
              placeholder="https://example.com"
              readOnly={readOnly}
              aria-invalid={linkMark !== undefined}
              aria-describedby={linkMark}
            />
          </Field>
        )}
        {!readOnly && (hasVideo || media.length > 1) && (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              {hasVideo
                ? "Google Business Profile does not take videos. Use an image, or remove this account from the post."
                : "Google Business Profile takes one image. Remove the others, or remove this account from the post."}
            </AlertDescription>
          </Alert>
        )}
      </>
    );
  }

  return null;
}
