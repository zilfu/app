import { Badge } from "@zilfu/design/badge";
import { FileTextIcon, MessageSquareIcon } from "lucide-react";
import { AccountAvatar } from "@/components/account-avatar";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { isStory } from "@/shared/lib/stories";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Media, Post } from "@/shared/types";

function MediaPreview({ media }: { media: Media }) {
  const imageUrl = useMediaImage();

  if (media.type === "image") {
    return (
      <img
        src={imageUrl(media.url, { width: 900 })}
        alt={media.alt ?? ""}
        className="size-full object-cover"
      />
    );
  }

  if (media.type === "video") {
    return <video src={media.url} controls preload="metadata" className="size-full object-cover" />;
  }

  return (
    <div className="flex size-full items-center justify-center bg-muted">
      <FileTextIcon className="size-6 text-muted-foreground" />
    </div>
  );
}

/** A post as its reviewers see it, with everything that will be published. */
export function PostPreview({ post }: { post: Post }) {
  const account = post.account;
  const media = post.media ?? [];

  return (
    <section
      className="overflow-hidden rounded-xl border bg-card shadow-xs"
      aria-label="Post preview"
    >
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <AccountAvatar
          social={account?.social}
          src={account?.avatar}
          name={account?.display_name}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{account?.display_name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {account?.handler ? `@${account.handler} · ` : ""}
            {account?.social ? platformNetworkName(account.social) : "Social account"}
          </p>
        </div>
        <Badge variant="outline" className="ml-auto capitalize">
          {isStory(post) ? "story" : (post.type ?? (media.length > 0 ? "media" : "text"))}
        </Badge>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <p className="text-base leading-relaxed whitespace-pre-wrap">
          {post.content?.trim() || (
            <span className="text-muted-foreground italic">No text content</span>
          )}
        </p>

        {media.length > 0 && (
          <div className={media.length === 1 ? "grid" : "grid grid-cols-2 gap-2"}>
            {media.map((item) => {
              return (
                <div
                  key={item.id}
                  className="aspect-square overflow-hidden rounded-lg border bg-muted"
                >
                  <MediaPreview media={item} />
                </div>
              );
            })}
          </div>
        )}

        {(post.children?.length ?? 0) > 0 && (
          <div className="flex flex-col gap-2 border-t pt-4">
            <p className="text-xs font-medium text-muted-foreground">Thread replies</p>
            {post.children.map((child, index) => {
              return (
                <div
                  key={child.id}
                  className="flex items-baseline gap-3 rounded-lg bg-muted/40 px-3 py-2.5"
                >
                  <span className="w-4 shrink-0 text-center text-xs font-semibold text-muted-foreground tabular-nums">
                    {index + 2}
                  </span>
                  <p className="text-sm whitespace-pre-wrap">{child.content}</p>
                </div>
              );
            })}
          </div>
        )}

        {(post.scheduled_comments?.length ?? 0) > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-dashed px-3 py-2.5">
            <MessageSquareIcon className="mt-0.5 size-4 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs font-medium">Follow-up comment</p>
              <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">
                {post.scheduled_comments?.[0]?.content}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
