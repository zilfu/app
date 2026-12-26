import { HeadingIcon, ImageIcon, LinkIcon, MonitorPlayIcon, TypeIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { BioBlock } from "../types";
import type { SocialLink } from "../use-cases/use-save-social-links";
import { displayUrl, withScheme } from "./urls";

/** The blocks people add one by one. The social icons are a block with an editor of its own. */
export type ContentBlockType = Exclude<BioBlock["type"], "social_icons">;

export const BLOCK_TYPES: {
  type: ContentBlockType;
  label: string;
  icon: LucideIcon;
}[] = [
  { type: "link", label: "Link", icon: LinkIcon },
  { type: "header", label: "Header", icon: HeadingIcon },
  { type: "text", label: "Text", icon: TypeIcon },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "embed", label: "Embed", icon: MonitorPlayIcon },
];

export function blockType(type: BioBlock["type"]) {
  return (
    BLOCK_TYPES.find((option) => {
      return option.type === type;
    }) ?? BLOCK_TYPES[0]
  );
}

function text(block: Pick<BioBlock, "content">, key: string): string {
  const value = block.content[key];

  return typeof value === "string" ? value : "";
}

export function blockTitle(block: Pick<BioBlock, "type" | "content">): string {
  switch (block.type) {
    case "link":
      return text(block, "label") || "Untitled link";
    case "image":
      return text(block, "alt") || "Image";
    case "embed":
      return displayUrl(text(block, "url")) || "Embed";
    default:
      return text(block, "text") || blockType(block.type).label;
  }
}

const PROVIDERS: Record<string, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
};

/** Where a link leads, or what kind of block it is. */
export function blockSubtitle(block: Pick<BioBlock, "type" | "content" | "embed">): string {
  if (block.type === "link") {
    return displayUrl(text(block, "url"));
  }

  return PROVIDERS[block.embed?.provider ?? ""] ?? blockType(block.type).label;
}

/** Get the blocks below the social icons, in their order on the page. */
export function contentBlocks(blocks: BioBlock[]): BioBlock[] {
  return blocks
    .filter((block) => {
      return block.type !== "social_icons";
    })
    .toSorted((a, b) => {
      return a.sort_order - b.sort_order;
    });
}

export function socialBlock(blocks: BioBlock[]): BioBlock | undefined {
  return blocks.find((block) => {
    return block.type === "social_icons";
  });
}

export function socialLinks(blocks: BioBlock[]): SocialLink[] {
  return (socialBlock(blocks)?.content.links as SocialLink[] | undefined) ?? [];
}

export type BlockContent = Record<string, unknown>;

export const EMPTY_CONTENT: Record<ContentBlockType, BlockContent> = {
  link: { label: "", url: "" },
  header: { text: "", size: "h2" },
  text: { text: "" },
  image: { path: "", alt: "", link_url: null },
  embed: { url: "" },
};

const REQUIRED: Record<ContentBlockType, string[]> = {
  link: ["label", "url"],
  header: ["text"],
  text: ["text"],
  image: ["path"],
  embed: ["url"],
};

/** Whether a block has all that it needs to be saved. */
export function isComplete(type: ContentBlockType, content: BlockContent): boolean {
  return REQUIRED[type].every((key) => {
    const value = content[key];

    return typeof value === "string" && value.trim() !== "";
  });
}

/** Complete the web addresses of a block, which people often type without their scheme. */
export function completeUrls(type: ContentBlockType, content: BlockContent): BlockContent {
  if (type === "image") {
    return {
      ...content,
      link_url: withScheme((content.link_url as string | null) ?? "") || null,
    };
  }

  if (type === "link" || type === "embed") {
    return {
      ...content,
      url: withScheme((content.url as string | undefined) ?? ""),
    };
  }

  return content;
}
