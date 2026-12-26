import { PlayIcon } from "lucide-react";
import { contentBlocks, socialLinks } from "../domain/blocks";
import { platformIcon } from "../domain/social-platforms";
import type { BioBlock, BioFontOption, BioPageSettings } from "../types";
import { BioSurface } from "./bio-surface";

export interface PreviewContent {
  title: string;
  description: string;
  avatar: string | null;
  blocks: BioBlock[];
  fonts: BioFontOption[];
}

interface Props extends PreviewContent {
  settings: BioPageSettings;
  /** Whether it is a small picture of the page, which leaves out what is slow to load. */
  isThumbnail?: boolean;
  className?: string;
}

/** How many blocks fit in a small picture of the page. */
const THUMBNAIL_BLOCKS = 5;

/** The page as visitors see it. Mirrors resources/views/bio/show.blade.php. */
export function BioPreview({
  title,
  description,
  avatar,
  blocks,
  fonts,
  settings,
  isThumbnail = false,
  className,
}: Props) {
  const visible = blocks.filter((block) => {
    return block.is_visible;
  });

  const links = socialLinks(visible);
  const content = contentBlocks(visible);

  return (
    // Inert, because its links would lead out of the editor.
    <div inert className="h-full">
      <BioSurface settings={settings} fonts={fonts} className={className}>
        <div className="bio-profile">
          {avatar && <img src={avatar} alt="" className="bio-avatar" />}
          {(title || description) && (
            <div className="bio-profile-info">
              {title && <p className="bio-title">{title}</p>}
              {description && <p className="bio-description">{description}</p>}
            </div>
          )}
        </div>
        {links.length > 0 && (
          <div className="bio-social-icons">
            {links.map((link, index) => {
              const Icon = platformIcon(link.platform);

              return (
                <span key={`${link.platform}-${index}`} className="bio-social-icon">
                  <Icon />
                </span>
              );
            })}
          </div>
        )}
        <div className="bio-blocks">
          {(isThumbnail ? content.slice(0, THUMBNAIL_BLOCKS) : content).map((block) => {
            return <PreviewBlock key={block.id} block={block} isThumbnail={isThumbnail} />;
          })}
        </div>
      </BioSurface>
    </div>
  );
}

function PreviewBlock({ block, isThumbnail }: { block: BioBlock; isThumbnail: boolean }) {
  const { type, content, image_url, embed } = block;

  switch (type) {
    case "link":
      return <span className="bio-link">{content.label as string}</span>;
    case "header":
      return (
        <div className={`bio-header bio-header--${content.size as string}`}>
          {content.text as string}
        </div>
      );
    case "text":
      return <div className="bio-text">{content.text as string}</div>;
    case "image":
      return image_url ? (
        <img
          src={image_url}
          alt={(content.alt as string | null) ?? ""}
          className="bio-image"
          loading="lazy"
        />
      ) : null;
    case "embed":
      if (!embed) {
        return null;
      }

      return (
        <div className={embed.aspect ? "bio-embed bio-embed-video" : "bio-embed"}>
          {isThumbnail ? (
            <span className="flex h-full min-h-20 items-center justify-center bg-black/80 text-white">
              <PlayIcon className="size-8 fill-current" />
            </span>
          ) : (
            <iframe
              src={embed.src}
              height={embed.height ?? undefined}
              title={`${embed.provider} embed`}
              loading="lazy"
              allow="encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </div>
      );
    default:
      return null;
  }
}
