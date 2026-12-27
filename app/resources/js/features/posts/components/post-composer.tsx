import { Alert, AlertDescription, AlertTitle } from "@zilfu/design/alert";
import { Button } from "@zilfu/design/button";
import { SheetFooter } from "@zilfu/design/sheet";
import { AlertTriangleIcon, Trash2Icon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { useMediaIssues } from "@/shared/hooks/use-media-issues";
import { useMediaUpload } from "@/shared/hooks/use-media-upload";
import { formatDateTime } from "@/shared/lib/dates";
import { limitsKeyFor } from "@/shared/lib/stories";
import {
  characterCountForSocial,
  characterLimitForSocial,
  commentLimitAcrossSocials,
  supportsScheduledComment,
} from "@/shared/platforms/capabilities";
import { useSocials } from "@/shared/platforms/use-socials";
import type { Account, Post, Slot, Space } from "@/shared/types";
import { composerMarks, visibleComposerIssues } from "../domain/composer-errors";
import {
  type ComposerDraft,
  composerSubmitLabel,
  DEFAULT_METADATA,
  isScheduledCommentEditable,
  metadataForAccount,
  metadataFromPost,
  ownsMetadata,
  publishesStory,
} from "../domain/post-composer";
import { useComposerAccounts } from "../hooks/use-composer-accounts";
import { useComposerComment } from "../hooks/use-composer-comment";
import { type ScheduleSeed, useComposerSchedule } from "../hooks/use-composer-schedule";
import { useCreatePost } from "../use-cases/use-create-post";
import { useLinkPreview } from "../use-cases/use-link-preview";
import { useUpdatePost } from "../use-cases/use-update-post";
import {
  ALL_CHANNELS,
  type ChannelCheck,
  ComposerAccountCard,
  ComposerAccountPicker,
  ComposerPreviewColumn,
} from "./composer-accounts";
import { ComposerCommentField } from "./composer-comment-field";
import { ComposerContentField } from "./composer-content-field";
import { ComposerDetails } from "./composer-details";
import { ComposerRequestedChanges } from "./composer-review";
import { ComposerSendButton } from "./composer-schedule-fields";
import { ComposerIssues, ComposerSheet, ComposerSheetPlaceholder } from "./composer-sheet";
import { MediaPickerDialog } from "./media-picker-dialog";
import { DocumentTitleField, NetworkSettings } from "./post-network-settings";
import { StoryContentField } from "./story-content-field";

type ComposerCommon = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  space: Space;
  canPublish?: boolean;
  onSuccess?: () => void;
};

/** The props that only apply to one intent are `never` in the other. */
export type PostComposerProps = ComposerCommon &
  (
    | {
        intent: "create";
        accounts: Account[];
        /** The time the composer was opened from in the calendar. */
        initialSlot?: { slot: Slot; date: Date } | null;
        post?: never;
        readOnly?: never;
        canDelete?: never;
        onDelete?: never;
      }
    | {
        intent: "edit";
        /** The post to edit, or null while none is selected. */
        post: Post | null;
        /** Whether to only show the post and its review. */
        readOnly?: boolean;
        canDelete?: boolean;
        /** Deletes the post, after a confirmation. */
        onDelete?: (post: Post) => void;
        accounts?: never;
        initialSlot?: never;
      }
  );

/** The composer, to write a new post, or to edit or read an existing one. */
export function PostComposer({
  intent,
  open,
  onOpenChange,
  space,
  canPublish = true,
  onSuccess,
  accounts,
  initialSlot,
  post = null,
  readOnly = false,
  canDelete = false,
  onDelete,
}: PostComposerProps) {
  const creating = intent === "create";

  const { socials } = useSocials();
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [content, setContent] = useState("");
  const [channel, setChannel] = useState<string>(ALL_CHANNELS);
  /** The document title of every LinkedIn account that doesn't have its own. */
  const [documentTitle, setDocumentTitle] = useState("");

  const account = post?.account ?? null;

  /** The accounts the post can go to. */
  const roster = useMemo(() => {
    return creating ? (accounts ?? []) : account ? [account] : [];
  }, [creating, accounts, account]);

  const activeAccounts = useMemo(() => {
    return roster.filter((a) => {
      return a.is_active;
    });
  }, [roster]);

  // Every connected account is selected at first.
  //
  // A disconnected account is still active, but posts to it would fail, so it must be
  // selected by hand.
  const publishableAccounts = useMemo(() => {
    return activeAccounts.filter((a) => {
      return !a.disconnected_at;
    });
  }, [activeAccounts]);

  // Without publish rights, a scheduled draft goes to approval when it is saved.
  const editingDraft = post ? String(post.status) === "3" : false;
  const canChooseSchedule = creating || canPublish || editingDraft;

  /** Get the initial date: the slot the composer was opened from, or now. */
  const openedAt = () => {
    if (!initialSlot) {
      return new Date();
    }

    const target = new Date(initialSlot.date);
    const [hours, minutes] = initialSlot.slot.time.split(":").map(Number);

    target.setHours(hours, minutes, 0, 0);

    return target;
  };

  const scheduleSeed = (): ScheduleSeed => {
    return creating
      ? { mode: "schedule", at: openedAt() }
      : {
          mode: editingDraft || !canChooseSchedule ? "draft" : "schedule",
          at: post?.scheduled_at ? new Date(post.scheduled_at) : undefined,
        };
  };

  const media = useMediaUpload();
  const schedule = useComposerSchedule(space.id, scheduleSeed);
  const comment = useComposerComment();

  const perAccount = useComposerAccounts(space.id, roster, () => {
    return creating
      ? publishableAccounts.map((a) => {
          return String(a.id);
        })
      : account
        ? [String(account.id)]
        : [];
  });

  const finish = () => {
    onOpenChange(false);
    media.reset();

    // Clear the published post, even when the sheet doesn't close.
    if (creating) {
      setContent("");
      setDocumentTitle("");
    }

    onSuccess?.();
  };

  const create = useCreatePost({ spaceId: space.id, onDone: finish });
  const update = useUpdatePost({ spaceId: space.id, onDone: finish });

  const submission = creating ? create : update;

  /** Hide the errors of accounts that are no longer selected. */
  const issues = useMemo(() => {
    return visibleComposerIssues(submission.errors.issues, perAccount.selectedIds);
  }, [submission.errors.issues, perAccount.selectedIds]);

  /** The field each error belongs to. */
  const marks = useMemo(() => {
    return composerMarks(issues);
  }, [issues]);

  /**
   * Open the comment when there is an error about it.
   *
   * An effect, so the user can still close it.
   */
  const commentMark = marks.any.comment;
  const openComment = comment.setOpen;

  useEffect(() => {
    if (commentMark !== undefined) {
      openComment(true);
    }
  }, [commentMark, openComment]);

  /** Clear the errors once the post changes, because they may no longer apply. */
  const clearIssues = submission.clearErrors;

  const linkPreview = useLinkPreview(content);

  const selectedAccounts = perAccount.selectedIds
    .map((id) => {
      return roster.find((a) => {
        return String(a.id) === id;
      });
    })
    .filter((a): a is Account => {
      return Boolean(a);
    });

  const selectedSocials = new Set(
    selectedAccounts.map((a) => {
      return a.social;
    }),
  );

  const contentSocial = selectedSocials.has("x") ? "x" : account?.social;

  const isStoryFor = (selected: Account) => {
    return publishesStory(selected, perAccount.metaFor(String(selected.id)));
  };

  /** The accounts that show the text, which a Story doesn't. */
  const textAccounts = selectedAccounts.filter((selected) => {
    return !isStoryFor(selected);
  });

  const storyOnly = selectedAccounts.length > 0 && textAccounts.length === 0;

  /** The lowest limit of the selected accounts. */
  const strictest = textAccounts
    .map((selected) => {
      return {
        social: selected.social,
        limit: characterLimitForSocial(selected.social, media.media),
      };
    })
    .filter((entry): entry is { social: string; limit: number } => {
      return entry.limit !== undefined;
    })
    .toSorted((left, right) => {
      return left.limit - right.limit;
    })[0];

  const strictestName = strictest
    ? (socials.find((platform) => {
        return platform.id === strictest.social;
      })?.name ?? strictest.social)
    : undefined;

  // Every selected network must accept the media, except for the shape of images. When
  // only some refuse that, the post still goes to the others.
  const {
    issues: mediaIssues,
    firstIssue: mediaIssue,
    warnings: mediaWarnings,
    firstWarning: mediaWarning,
  } = useMediaIssues(media.media, [
    ...new Set(
      selectedAccounts.map((selected) => {
        return limitsKeyFor(selected.social, isStoryFor(selected));
      }),
    ),
  ]);

  // Without publish rights, anything but a draft goes to approval.
  const goesToApproval = !canPublish && canChooseSchedule && schedule.mode !== "draft";

  // Based on the platform only. An account without the permission is flagged on the
  // accounts page.
  const commentEligible = textAccounts.filter((a) => {
    return supportsScheduledComment(a.social);
  });

  const canScheduleComment =
    commentEligible.length > 0 && (creating || comment.existing !== null || !readOnly);

  /** The open version, or the shared one once its account is deselected. */
  const fanOut = creating && selectedAccounts.length > 1;
  const activeChannel = fanOut && perAccount.selectedIds.includes(channel) ? channel : ALL_CHANNELS;

  const channelAccount =
    activeChannel === ALL_CHANNELS
      ? null
      : (selectedAccounts.find((selected) => {
          return String(selected.id) === activeChannel;
        }) ?? null);

  const channelId = channelAccount ? String(channelAccount.id) : null;
  const channelCustomized = channelId !== null && channelId in perAccount.overrides;

  /**
   * The account whose settings are shown for a new post.
   *
   * A required setting must always have its field on the page.
   */
  const settingsAccount = creating
    ? fanOut
      ? channelAccount
      : (selectedAccounts[0] ?? null)
    : null;

  const pdf = media.media.find((m) => {
    return m.type === "document";
  });

  /** Whether the open version is the one of several LinkedIn accounts, or of the only one. */
  const sharesDocumentTitle =
    creating &&
    channelAccount === null &&
    pdf !== undefined &&
    selectedAccounts.length > 0 &&
    selectedAccounts.every((selected) => {
      return selected.social === "linkedin";
    });

  /** The only account, whose own title is shown and replaced by the shared one. */
  const soleAccountId = selectedAccounts.length === 1 ? String(selectedAccounts[0].id) : null;

  const soleTitle = soleAccountId ? perAccount.metaFor(soleAccountId).title : "";

  /** Whether the open version is only a Story, which has a file and no text. */
  const showsStory = channelAccount ? isStoryFor(channelAccount) : storyOnly;

  const noun = storyOnly ? "Story" : "Post";

  /** The status of each selected account, with the most urgent problem first. */
  const checks: ChannelCheck[] = selectedAccounts.map((selected) => {
    const id = String(selected.id);
    const text = perAccount.overrides[id] ?? content;
    const limit = characterLimitForSocial(selected.social, media.media);
    const count = characterCountForSocial(text, selected.social);
    const meta = perAccount.metaFor(id);
    const usage = limit !== undefined ? `${count} / ${limit}` : `${count} characters`;
    const story = isStoryFor(selected);

    const refused = Object.values(marks.byAccount[id] ?? {}).some((entry) => {
      return entry !== undefined;
    });

    const missing =
      selected.social === "pinterest" && meta.board_id === ""
        ? "Needs a board"
        : selected.social === "youtube" && meta.title.trim() === ""
          ? "Needs a video title"
          : selected.social === "google_business" &&
              !["", "CALL"].includes(meta.call_to_action) &&
              meta.link.trim() === ""
            ? "Needs a link for its button"
            : null;

    if (refused) {
      return {
        account: selected,
        state: "refused",
        detail: "Has a problem — see the banner above",
        story,
      };
    }

    if (story) {
      return media.media.length === 1
        ? {
            account: selected,
            state: "ok",
            detail: storyOnly ? "Story" : "Story · Text not shown",
            story,
          }
        : {
            account: selected,
            state: "setup",
            detail:
              media.media.length === 0
                ? "Story · Needs an image or a video"
                : "Story · Takes one image or video",
            story,
          };
    }

    if (limit !== undefined && count > limit) {
      return { account: selected, state: "long", detail: `Too long · ${usage}`, story };
    }

    if (missing) {
      return { account: selected, state: "setup", detail: missing, story };
    }

    if (id in perAccount.overrides) {
      return { account: selected, state: "custom", detail: `Customized · ${usage}`, story };
    }

    return { account: selected, state: "ok", detail: `Main post · ${usage}`, story };
  });

  /** Only shown when there is a comment. */
  const showComment = comment.open || comment.existing !== null || comment.content.trim() !== "";

  // The comment must fit the lowest limit.
  const commentLimit = commentLimitAcrossSocials(
    commentEligible.map((a) => {
      return a.social;
    }),
  );

  /** Always shown, so the sheet keeps its width when accounts are selected. */
  const showColumn = true;

  const onPickMedia = (next: Parameters<typeof media.initialize>[0]) => {
    clearIssues();
    media.initialize(next);
  };

  /** Errors don't cover a new account. When one is removed, its errors hide themselves. */
  const onToggleAccount = (id: string) => {
    const { removed } = perAccount.toggle(id);

    if (!removed) {
      clearIssues();
    }
  };

  useEffect(() => {
    if (!open || (!creating && !post)) {
      return;
    }

    create.clearErrors();
    create.reset();
    update.clearErrors();

    setContent(creating ? "" : (post?.content ?? ""));
    setChannel(ALL_CHANNELS);
    setDocumentTitle("");
    media.initialize(creating ? [] : (post?.media ?? []));
    comment.reset(creating ? null : (post?.scheduled_comments?.[0] ?? null));

    if (creating) {
      perAccount.reset({
        selectedIds: publishableAccounts.map((a) => {
          return String(a.id);
        }),
      });

      schedule.reset(scheduleSeed());

      return;
    }

    if (!post || !post.account) {
      return;
    }

    perAccount.reset({
      selectedIds: [String(post.account.id)],
      metadata: { [String(post.account.id)]: metadataFromPost(post.metadata) },
    });

    schedule.reset(scheduleSeed());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post?.id]);

  const draft = (): ComposerDraft => {
    return {
      mode: schedule.mode,
      at: schedule.computeAt(),
      media: media.media.map((m) => {
        return { url: m.url, type: m.type };
      }),
      /**
       * Always include an existing comment, because null would delete it. A Story can't
       * have one.
       */
      comment:
        !storyOnly && (canScheduleComment || comment.existing !== null) ? comment.draft() : null,
      items: selectedAccounts.map((selected) => {
        const id = String(selected.id);
        const meta = perAccount.metaFor(id);

        return {
          account: selected,
          content: perAccount.overrides[id] ?? content,
          metadata: metadataForAccount(
            selected,
            selected.social === "linkedin" ? { ...meta, title: meta.title || documentTitle } : meta,
            media.media,
          ),
        };
      }),
    };
  };

  const submit = async () => {
    const mode = schedule.mode;

    // Enter still submits a form with read-only fields.
    if (readOnly) {
      return;
    }

    clearIssues();

    /** The server publishes a post without a date right away, so refuse that here. */
    if (mode !== "draft" && schedule.issue) {
      submission.refuse(schedule.issue, "at");

      return;
    }

    if (creating) {
      if (perAccount.selectedIds.length === 0) {
        create.refuse("Select at least one account.");

        return;
      }

      create.submit(draft());

      return;
    }

    if (!post || !account) {
      return;
    }

    await update.submit({
      post,
      draft: draft(),
      canPublish,
      goesToApproval: !canPublish && canChooseSchedule && mode !== "draft",
      existingComment: comment.existing,
    });
  };

  const onSubmit = useFormSubmission(() => {
    return void submit();
  });

  if (!creating && (!post || !account)) {
    return <ComposerSheetPlaceholder open={open} onOpenChange={onOpenChange} />;
  }

  // Show the feedback next to the post. The review itself is on the approvals page.
  const requestedChanges =
    !readOnly && post?.review?.decision === "changes_requested" ? post.review : null;

  const isError = !creating && String(post?.status) === "2";
  const errorMessage = typeof post?.metadata?.error === "string" ? post.metadata.error : undefined;
  const failedAt = typeof post?.metadata?.failed_at === "string" ? post.metadata.failed_at : null;

  const cancelComment = async () => {
    if (!comment.existing) {
      return;
    }

    // Keep the sheet open to show the error.
    if (!(await update.cancelComment(comment.existing.id))) {
      return;
    }

    // Not finish(), which would empty the sheet while it closes.
    onOpenChange(false);
    onSuccess?.();
  };

  const singleAccountId = account ? String(account.id) : "";

  const main = (
    <>
      {isError && (
        <Alert variant="destructive">
          <AlertTriangleIcon />
          <AlertTitle>This post failed to publish</AlertTitle>
          <AlertDescription>
            <p>{errorMessage ?? "An unknown error occurred while publishing."}</p>
            <p className="text-xs">
              {failedAt ? `Failed ${formatDateTime(failedAt)}. ` : ""}
              Update the schedule to try again, or use Retry from the posts list.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {creating ? (
        <ComposerAccountPicker
          accounts={activeAccounts}
          selectedIds={perAccount.selectedIds}
          onToggle={onToggleAccount}
          onSelect={(ids) => {
            // Errors don't cover new accounts.
            if (perAccount.select(ids).added) {
              clearIssues();
            }
          }}
          marks={marks}
        />
      ) : (
        account && <ComposerAccountCard account={account} />
      )}

      {requestedChanges && <ComposerRequestedChanges review={requestedChanges} />}

      {showsStory ? (
        <StoryContentField
          media={media.media}
          mediaIssues={mediaIssues}
          mediaError={mediaIssue ?? undefined}
          mediaWarnings={mediaWarnings}
          mediaWarning={mediaWarning ?? undefined}
          onRemoveMedia={readOnly ? undefined : media.remove}
          onReorderMedia={readOnly ? undefined : media.reorder}
          onAddMedia={
            readOnly
              ? undefined
              : () => {
                  return setMediaPickerOpen(true);
                }
          }
          uploading={media.uploading}
        />
      ) : (
        <ComposerContentField
          grow
          onReset={
            channelCustomized
              ? () => {
                  return perAccount.resetOverride(channelId!);
                }
              : undefined
          }
          value={channelId ? (perAccount.overrides[channelId] ?? content) : content}
          onChange={(next) => {
            clearIssues();

            if (channelId) {
              perAccount.setOverride(channelId, next);
            } else {
              setContent(next);
            }
          }}
          ariaLabel={
            channelAccount
              ? `Text for ${channelAccount.display_name} (@${channelAccount.handler})`
              : undefined
          }
          readOnly={readOnly}
          autoFocus={!readOnly}
          media={media.media}
          mediaIssues={mediaIssues}
          mediaError={mediaIssue ?? undefined}
          mediaWarnings={mediaWarnings}
          mediaWarning={mediaWarning ?? undefined}
          onRemoveMedia={readOnly ? undefined : media.remove}
          onReorderMedia={readOnly ? undefined : media.reorder}
          onAddMedia={
            readOnly
              ? undefined
              : () => {
                  return setMediaPickerOpen(true);
                }
          }
          uploading={media.uploading}
          linkPreview={linkPreview}
          // An account's error marks that account's tab only.
          mark={
            channelId
              ? marks.byAccount[channelId]?.content
              : fanOut
                ? marks.shared.content
                : marks.any.content
          }
          social={channelAccount?.social ?? strictest?.social ?? contentSocial}
          limit={
            channelAccount
              ? characterLimitForSocial(channelAccount.social, media.media)
              : strictest?.limit
          }
          limitLabel={channelAccount ? undefined : strictestName}
          onAddComment={
            canScheduleComment && !showComment && !readOnly
              ? () => {
                  return comment.setOpen(true);
                }
              : undefined
          }
        />
      )}

      {sharesDocumentTitle && (
        <DocumentTitleField
          id="linkedin-document-title"
          value={soleTitle || documentTitle}
          onChange={(title) => {
            clearIssues();
            setDocumentTitle(title);

            if (soleAccountId && soleTitle) {
              perAccount.patchMeta(soleAccountId, { title: "" });
            }
          }}
          fallback={pdf.name}
          mark={marks.any.title}
        />
      )}

      {settingsAccount && ownsMetadata(settingsAccount) && !sharesDocumentTitle && (
        <NetworkSettings
          account={settingsAccount}
          meta={perAccount.metadata[String(settingsAccount.id)] ?? DEFAULT_METADATA}
          onPatch={(patch) => {
            clearIssues();
            perAccount.patchMeta(String(settingsAccount.id), patch);
          }}
          onUpdate={(fn) => {
            return perAccount.updateMeta(String(settingsAccount.id), fn);
          }}
          boards={perAccount.boards[String(settingsAccount.id)] ?? []}
          media={media.media}
          disclosure={perAccount.disclosure[String(settingsAccount.id)] ?? false}
          onDisclosureChange={(checked) => {
            return perAccount.setDisclosure(String(settingsAccount.id), checked);
          }}
          topicTagMark={marks.byAccount[String(settingsAccount.id)]?.topicTag}
          titleMark={marks.byAccount[String(settingsAccount.id)]?.title}
          linkMark={marks.byAccount[String(settingsAccount.id)]?.link}
          sharedDocumentTitle={documentTitle}
        />
      )}

      {canScheduleComment && showComment && (
        <ComposerCommentField
          onOpenChange={comment.setOpen}
          content={comment.content}
          onContentChange={comment.setContent}
          delayMinutes={comment.delayMinutes}
          onDelayChange={comment.setDelayMinutes}
          limit={commentLimit}
          existing={comment.existing}
          readOnly={readOnly}
          showNetworksNote={creating}
          mark={marks.any.comment}
          onCancel={
            comment.existing && isScheduledCommentEditable(comment.existing.status)
              ? cancelComment
              : undefined
          }
        />
      )}

      {!creating && account && (
        <NetworkSettings
          account={account}
          meta={perAccount.metadata[singleAccountId] ?? DEFAULT_METADATA}
          onPatch={(patch) => {
            clearIssues();
            perAccount.patchMeta(singleAccountId, patch);
          }}
          onUpdate={(fn) => {
            return perAccount.updateMeta(singleAccountId, fn);
          }}
          boards={perAccount.boards[singleAccountId] ?? []}
          media={media.media}
          readOnly={readOnly}
          disclosure={perAccount.disclosure[singleAccountId] ?? false}
          onDisclosureChange={(checked) => {
            return perAccount.setDisclosure(singleAccountId, checked);
          }}
          topicTagMark={marks.any.topicTag}
          titleMark={marks.any.title}
          linkMark={marks.any.link}
          cancelsComment={
            comment.existing !== null && isScheduledCommentEditable(comment.existing.status)
          }
        />
      )}
    </>
  );

  return (
    <ComposerSheet
      open={open}
      onOpenChange={onOpenChange}
      title={creating ? `Create ${noun}` : readOnly ? `View ${noun}` : `Edit ${noun}`}
      widthClassName="data-[side=right]:sm:max-w-4xl"
      onSubmit={onSubmit}
      overlays={
        mediaPickerOpen ? (
          <MediaPickerDialog
            open
            onOpenChange={setMediaPickerOpen}
            spaceId={space.id}
            value={media.media}
            persistedMediaUrls={post?.media.map((item) => {
              return item.url;
            })}
            onSelect={onPickMedia}
          />
        ) : undefined
      }
    >
      <ComposerIssues
        title={
          readOnly
            ? "That didn't go through"
            : creating
              ? "This post can't be published"
              : "This post can't be saved"
        }
        issues={issues}
      />

      {showColumn ? (
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 lg:flex lg:space-y-0 lg:overflow-hidden lg:p-0">
          <div className="flex flex-col gap-4 lg:flex-1 lg:overflow-y-auto lg:p-6">{main}</div>
          {showColumn && (
            <ComposerPreviewColumn
              checks={checks}
              active={activeChannel}
              onChange={setChannel}
              sharedContent={content}
              overrides={perAccount.overrides}
              media={media.media}
              details={post ? <ComposerDetails post={post} /> : undefined}
              showAccounts={creating}
              onSelectAll={
                creating && activeAccounts.length > 0
                  ? () => {
                      perAccount.select(
                        activeAccounts.map((a) => {
                          return String(a.id);
                        }),
                      );
                      clearIssues();
                    }
                  : undefined
              }
            />
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">{main}</div>
      )}

      {!readOnly && (
        <SheetFooter className="flex-row items-center gap-2 border-t px-6 py-4">
          {!creating && canDelete && onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Delete post"
              title="Delete post"
              className="text-muted-foreground hover:text-destructive"
              disabled={submission.processing || media.uploading}
              onClick={() => {
                if (post) {
                  onDelete(post);
                }
              }}
            >
              <Trash2Icon />
            </Button>
          )}
          <div className="ml-auto">
            <ComposerSendButton
              label={composerSubmitLabel(intent, schedule.mode, goesToApproval)}
              mode={schedule.mode}
              onModeChange={(next) => {
                clearIssues();
                schedule.onModeChange(next);
              }}
              scheduledAt={schedule.scheduledAt}
              onScheduledAtChange={(next) => {
                clearIssues();
                schedule.setScheduledAt(next);
              }}
              availableSlots={schedule.availableSlots}
              selectedSlotMs={schedule.selectedSlotMs}
              onSlotChange={(next) => {
                clearIssues();
                schedule.setSelectedSlotMs(next);
              }}
              canChoose={canChooseSchedule}
              disabled={submission.processing || media.uploading || mediaIssue !== null}
              atMark={marks.any.at}
              onOpen={schedule.loadSlots}
            />
          </div>
        </SheetFooter>
      )}
    </ComposerSheet>
  );
}
