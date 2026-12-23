import { Button } from "@zilfu/design/button";
import { CircleAlertIcon, CircleCheckIcon, LoaderCircleIcon } from "lucide-react";
import { DateTime } from "luxon";
import { AccountAvatar } from "@/components/account-avatar";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Account } from "@/shared/types";
import type { PostStage } from "../domain/activity";
import type { PostToolInput } from "../types";
import { ChatMediaTile } from "./chat-media-tile";

type MediaItem = { url: string; type: string };

/** The settings worth a plain name. Any other is shown under its own key. */
const SETTING_LABELS: Record<string, string> = {
  title: "Title",
  link: "Link",
  privacy_status: "Who can see it",
  privacy_level: "Who can see it",
  made_for_kids: "Made for kids",
  allow_comments: "Comments",
  allow_duet: "Duets",
  allow_stitch: "Stitches",
  branded_content: "Branded content",
  brand_organic: "Promotes your own brand",
  topic_tag: "Topic",
  post_type: "Post type",
  board_id: "Board",
  category_id: "Category",
  cover_image_url: "Cover image",
};

function settingValue(value: string | number | boolean | null): string {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return String(value).replaceAll("_", " ").toLowerCase();
}

function MediaList({ media }: { media: MediaItem[] }) {
  if (media.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {media.map((file) => {
        return (
          <li key={file.url}>
            <ChatMediaTile {...file} />
          </li>
        );
      })}
    </ul>
  );
}

type PostItem = NonNullable<PostToolInput["items"]>[number];

function PostPreview({ item, account }: { item: PostItem; account?: Account }) {
  const social = account?.social ?? item.social;
  const network = social ? platformNetworkName(social) : "Social account";

  const settings = Object.entries(item.metadata ?? {}).filter(([, value]) => {
    return value !== null && value !== "";
  });

  return (
    <li className="flex flex-col gap-3 px-4 py-3.5">
      <div className="flex items-center gap-2.5">
        <AccountAvatar
          social={social}
          src={account?.avatar}
          name={account?.display_name}
          size="sm"
        />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-medium">
            {account?.display_name ?? `Account ${item.account_id}`}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {account?.handler ? `@${account.handler} · ` : ""}
            {network}
          </p>
        </div>
      </div>

      {item.main?.content && (
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
          {item.main.content}
        </p>
      )}
      <MediaList media={item.main?.media ?? []} />

      {(item.children ?? []).length > 0 && (
        <ol aria-label="Replies in the thread" className="flex flex-col gap-3 border-l pl-3">
          {(item.children ?? []).map((reply, index) => {
            return (
              <li key={index} className="flex flex-col gap-1.5">
                <p className="text-xs text-muted-foreground">Reply {index + 1}</p>
                {reply.content && (
                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                    {reply.content}
                  </p>
                )}
                <MediaList media={reply.media ?? []} />
              </li>
            );
          })}
        </ol>
      )}

      {settings.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {settings.map(([key, value]) => {
            return (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{SETTING_LABELS[key] ?? key}</dt>
                <dd className="break-all">{settingValue(value)}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </li>
  );
}

/** What became of the post, in the place its buttons were. */
function Outcome({ stage, scheduled }: { stage: PostStage; scheduled: boolean }) {
  if (stage.stage === "sending") {
    return (
      <>
        <LoaderCircleIcon aria-hidden className="size-4 shrink-0 animate-spin" />
        {scheduled ? "Scheduling…" : "Publishing…"}
      </>
    );
  }

  if (stage.stage === "done") {
    return (
      <>
        <CircleCheckIcon aria-hidden className="size-4 shrink-0 text-primary" />
        <span className="text-foreground">{stage.text}</span>
      </>
    );
  }

  return (
    <>
      <CircleAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />
      <span className="min-w-0 break-words text-foreground">
        {stage.stage === "failed"
          ? `Not ${scheduled ? "scheduled" : "published"}. ${stage.text}`.trim()
          : "Interrupted. Check your posts to see if it was created."}
      </span>
    </>
  );
}

/**
 * The post the assistant wants to send, for the person to confirm, and then
 * what became of it.
 *
 * It is drawn from the tool call's own arguments, not from what the assistant
 * said about them, and it leaves nothing out: every reply in a thread, every
 * file and every setting is shown, because confirming is agreeing to all of it.
 */
export function ConfirmPostCard({
  input,
  stage,
  accounts,
  timezone,
  spaceId,
  onDecide,
}: {
  input: PostToolInput;
  stage: PostStage;
  accounts: Account[];
  timezone: string;
  spaceId: number | null;
  onDecide: (approved: boolean) => void;
}) {
  const items = input.items ?? [];
  const scheduled = typeof input.at === "number";
  const asking = stage.stage === "asking";
  const noun = items.length > 1 ? "posts" : "post";
  const these = items.length > 1 ? "these posts" : "this post";

  const when = scheduled
    ? `${DateTime.fromMillis(input.at as number, { zone: timezone }).toLocaleString(DateTime.DATETIME_MED_WITH_WEEKDAY)} (${timezone})`
    : null;

  const elsewhere = input.space_id !== undefined && input.space_id !== spaceId;

  const title = asking
    ? scheduled
      ? `Schedule ${these}?`
      : `Publish ${these} now?`
    : `Your ${noun}`;

  return (
    <section
      aria-label={
        asking ? (scheduled ? "Confirm scheduling" : "Confirm publishing") : `Your ${noun}`
      }
      className="w-full overflow-hidden rounded-xl border bg-card shadow-xs"
    >
      <header className="flex flex-col gap-0.5 border-b px-4 py-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {when && (
          <p className="text-xs text-muted-foreground">
            {asking ? "Goes out" : "For"} {when}
          </p>
        )}
        {elsewhere && (
          <p className="text-xs font-medium text-destructive">
            This is for another space than the one you have open.
          </p>
        )}
      </header>

      <ul className="divide-y">
        {items.map((item, index) => {
          return (
            <PostPreview
              key={index}
              item={item}
              account={accounts.find((account) => {
                return account.id === item.account_id;
              })}
            />
          );
        })}
      </ul>

      <footer className="flex min-h-13 items-center gap-2 border-t px-4 py-3 text-sm text-muted-foreground">
        {asking ? (
          <>
            <Button
              onClick={() => {
                return onDecide(true);
              }}
            >
              {scheduled ? "Schedule" : "Publish"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                return onDecide(false);
              }}
            >
              Cancel
            </Button>
          </>
        ) : (
          <Outcome stage={stage} scheduled={scheduled} />
        )}
      </footer>
    </section>
  );
}
