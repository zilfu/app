import { Link } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { PlusIcon } from "lucide-react";
import { AccountAvatar } from "@/components/account-avatar";
import { VideoPreview } from "@/components/video-preview";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { cn } from "@/shared/lib/utils";
import type { Post } from "@/shared/types";
import { scheduleTiles, tileLabel, type PostTile } from "../domain/schedule-tiles";

/** More than this and the avatars cover the picture. */
const MAX_AVATARS = 3;

const TILE =
  "group w-40 shrink-0 cursor-pointer rounded-lg text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:w-auto lg:min-w-0";

const SQUARE = "relative mb-2.5 flex aspect-square w-full overflow-hidden rounded-lg";

/** What the post looks like: its first picture, or its words when it has none. */
function PostPicture({ post }: { post: Post }) {
  const img = useMediaImage();
  const media = post.media[0];

  if (!media) {
    return (
      <span className="line-clamp-5 h-fit p-3 text-[0.8125rem] leading-5 break-words">
        {post.content}
      </span>
    );
  }

  if (media.type === "video") {
    return <VideoPreview src={media.url} />;
  }

  return (
    <img
      src={img(media.url, { width: 480 })}
      alt={media.alt ?? ""}
      loading="lazy"
      decoding="async"
      onError={(event) => {
        if (event.currentTarget.src !== media.url) {
          event.currentTarget.src = media.url;
        }
      }}
      className="size-full object-cover"
    />
  );
}

function PostCard({
  tile,
  label,
  onOpen,
}: {
  tile: PostTile;
  label: string;
  onOpen: (post: Post) => void;
}) {
  const { post, accounts } = tile;
  const hasMedia = post.media.length > 0;

  return (
    <button
      type="button"
      className={TILE}
      onClick={() => {
        return onOpen(post);
      }}
    >
      <span className={cn(SQUARE, hasMedia ? "bg-muted" : "bg-card")}>
        <PostPicture post={post} />
        <span
          aria-hidden
          className="absolute inset-0 rounded-lg ring-1 ring-foreground/10 transition-colors ring-inset group-hover:bg-foreground/5"
        />
        <span className="absolute bottom-2.5 left-2.5 flex gap-1">
          {accounts.slice(0, MAX_AVATARS).map((account) => {
            return (
              <AccountAvatar
                key={account.id}
                social={account.social}
                src={account.avatar}
                name={account.display_name}
                size="sm"
                announceNetwork
                className="rounded-full ring-2 ring-card"
              />
            );
          })}
        </span>
      </span>
      <span className="block font-medium tabular-nums">{label}</span>
      <span className="block truncate text-[0.8125rem] text-muted-foreground">
        {/* Without a picture the words are already in the square. */}
        {hasMedia && post.content
          ? post.content
          : accounts
              .map((account) => {
                return account.display_name;
              })
              .join(", ")}
      </span>
    </button>
  );
}

/** The next posts to go out, with room to write another. */
export function GoingOutNext({
  posts,
  freeSlots,
  onOpen,
  onWrite,
}: {
  posts: Post[];
  /** The space's next free posting times, empty when it has none set up. */
  freeSlots: string[];
  onOpen: (post: Post) => void;
  onWrite: (at: Date) => void;
}) {
  const { canCreate, canManageSettings } = usePermissions();
  const now = new Date();
  const tiles = scheduleTiles({ posts, freeSlots, canCreate, now });
  const needsTimes = canCreate && canManageSettings && freeSlots.length === 0;

  return (
    <section>
      <div className="mb-3 flex h-8 items-center justify-between gap-3">
        <h2 className="text-base font-medium">Going out next</h2>
        <Button variant="outline" asChild>
          {needsTimes ? (
            <Link href="/settings/posting-times">Set posting times</Link>
          ) : (
            <Link href="/posts?tab=all&view=calendar">Open calendar</Link>
          )}
        </Button>
      </div>
      {tiles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing is scheduled yet.</p>
      ) : (
        // The padding, taken back by the margin, keeps focus rings from being clipped.
        <div className="-mx-6 -my-1 flex gap-3 overflow-x-auto px-6 py-1 lg:grid lg:grid-cols-5">
          {tiles.map((tile) => {
            const label = tileLabel(tile, now);

            if (tile.kind === "post") {
              return <PostCard key={tile.key} tile={tile} label={label} onOpen={onOpen} />;
            }

            return (
              <button
                key={tile.key}
                type="button"
                className={TILE}
                onClick={() => {
                  return onWrite(tile.at);
                }}
              >
                <span
                  className={cn(
                    SQUARE,
                    "items-center justify-center gap-1.5 border-[1.5px] border-dashed border-foreground/20 font-medium text-muted-foreground transition-colors group-hover:border-primary group-hover:text-primary",
                  )}
                >
                  <PlusIcon className="size-4" />
                  Write a post
                </span>
                <span className="block font-medium tabular-nums">{label}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground">
                  {tile.isSlot ? "Free posting time" : "Nothing planned"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
