import { AccountAvatar } from "@/components/account-avatar";
import { fillsStory } from "@/shared/lib/stories";
import { platformNetworkName } from "@/shared/platforms/registry";
import type { Account, Media } from "@/shared/types";

/**
 * A rough preview of a Story, in the 9:16 frame of a phone.
 *
 * The media is never cropped, so a file with another shape shows its empty space, with a hint.
 */
export function StoryPreview({ account, media }: { account: Account; media: Media[] }) {
  const item = media[0];

  return (
    <div className="flex flex-col gap-2">
      <StoryFrame account={account} item={item} />
      {item && !fillsStory(item) && (
        <p className="mx-auto max-w-60 text-center text-xs text-muted-foreground">
          This file isn't 9:16. {platformNetworkName(account.social)} may crop it or leave empty
          space around it.
        </p>
      )}
    </div>
  );
}

function StoryFrame({ account, item }: { account: Account; item?: Media }) {
  return (
    <article
      aria-label={`Story preview on ${platformNetworkName(account.social)}`}
      className="relative mx-auto aspect-[9/16] w-full max-w-60 overflow-hidden rounded-xl border bg-neutral-900 text-white shadow-xs"
    >
      {item?.type === "video" && (
        <video src={item.url} muted className="absolute inset-0 size-full object-contain" />
      )}
      {item?.type === "image" && (
        <img src={item.url} alt="" className="absolute inset-0 size-full object-contain" />
      )}
      {!item && (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/70">
          Your image or video will show here.
        </p>
      )}

      <header className="absolute inset-x-0 top-0 flex flex-col gap-2.5 bg-linear-to-b from-black/60 to-transparent p-3 pb-8">
        <span aria-hidden className="h-0.5 w-full overflow-hidden rounded-full bg-white/40">
          <span className="block h-full w-1/3 rounded-full bg-white" />
        </span>
        <div className="flex items-center gap-2">
          <AccountAvatar
            social={account.social}
            src={account.avatar}
            name={account.display_name}
            size="sm"
          />
          <span className="min-w-0 flex-1 truncate text-xs font-semibold">
            {account.display_name}
          </span>
          <span className="text-xs text-white/80">now</span>
        </div>
      </header>
    </article>
  );
}
