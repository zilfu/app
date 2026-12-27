import { Badge } from "@zilfu/design/badge";
import { Button } from "@zilfu/design/button";
import { FileTextIcon, MessageCircleIcon } from "lucide-react";
import { AccountAvatar } from "@/components/account-avatar";
import { useMediaImage } from "@/shared/hooks/use-media-image";
import { isStory } from "@/shared/lib/stories";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Media, Post } from "@/shared/types";

/** A post close to how its followers will see it, with everything that will be published. */
export function PostPreview({ post }: { post: Post }) {
  const { account } = post;
  const media = post.media ?? [];
  const comment = post.scheduled_comments?.[0];

  return (
    <section
      aria-label="Post preview"
      className="mx-auto w-full max-w-md divide-y overflow-hidden rounded-xl border bg-card shadow-sm"
    >
      <div>
        <header className="flex items-center gap-3 px-4 py-3.5">
          <AccountAvatar
            social={account?.social}
            src={account?.avatar}
            name={account?.display_name}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{account?.display_name}</p>
            <p className="truncate text-[0.8125rem] text-muted-foreground">
              {account?.handler ? `@${account.handler} · ` : ""}
              {account?.social ? platformNetworkName(account.social) : "Social account"}
            </p>
          </div>
          {isStory(post) && <Badge variant="outline">Story</Badge>}
        </header>

        <p className="px-4 pb-4 text-[0.9375rem] leading-relaxed whitespace-pre-wrap">
          {post.content?.trim() || <span className="text-muted-foreground italic">No text</span>}
        </p>

        <MediaGrid media={media} />
      </div>

      {(post.children ?? []).map((child, index) => {
        return (
          <div key={child.id} className="flex flex-col">
            <p className="flex gap-3 px-4 py-3.5 text-[0.9375rem] leading-relaxed">
              <span className="text-muted-foreground tabular-nums">{index + 2}</span>
              <span className="whitespace-pre-wrap">{child.content}</span>
            </p>
            <MediaGrid media={child.media ?? []} />
          </div>
        );
      })}

      {comment && (
        <div className="flex items-start gap-3 px-4 py-3.5">
          <MessageCircleIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 text-sm">
            <p className="font-medium">First comment</p>
            <p className="mt-0.5 whitespace-pre-wrap text-muted-foreground">{comment.content}</p>
          </div>
        </div>
      )}
    </section>
  );
}

/** Whole files, because nobody can approve the part that was cut off. */
function MediaGrid({ media }: { media: Media[] }) {
  const alone = media.length === 1;

  if (media.length === 0) {
    return null;
  }

  return (
    <div className={cn("bg-muted", !alone && "grid grid-cols-2 gap-0.5")}>
      {media.map((item) => {
        return (
          <MediaFile
            key={item.id}
            media={item}
            className={cn("block w-full", !alone && "aspect-square object-contain")}
          />
        );
      })}
    </div>
  );
}

function MediaFile({ media, className }: { media: Media; className: string }) {
  const imageUrl = useMediaImage();

  if (media.type === "image") {
    return (
      <img src={imageUrl(media.url, { width: 1000 })} alt={media.alt ?? ""} className={className} />
    );
  }

  if (media.type === "video") {
    return <video src={media.url} controls preload="metadata" className={className} />;
  }

  return (
    <div className="flex h-40 flex-col items-center justify-center gap-3 px-4 text-sm text-muted-foreground">
      <span className="flex max-w-full items-center gap-2">
        <FileTextIcon className="size-5 shrink-0" />
        <span className="truncate">{media.name || "PDF"}</span>
      </span>
      <Button variant="outline" size="sm" asChild>
        <a href={media.url} target="_blank" rel="noopener noreferrer">
          Open PDF
        </a>
      </Button>
    </div>
  );
}
