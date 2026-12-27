import {
  FaBehance,
  FaDiscord,
  FaEnvelope,
  FaGithub,
  FaGlobe,
  FaTelegram,
  FaTwitch,
} from "react-icons/fa6";
import type { IconType } from "react-icons/lib";
import { PLATFORMS, type PlatformId } from "@/shared/platforms/registry";

/** The labels that differ from the platform's name. */
const BIO_LABELS: Partial<Record<PlatformId, string>> = {
  facebook: "Facebook",
  x: "X / Twitter",
};

/** Platforms for links only, which can't be connected. */
const EXTRA_PLATFORMS: { id: string; label: string; icon: IconType }[] = [
  { id: "twitch", label: "Twitch", icon: FaTwitch },
  { id: "discord", label: "Discord", icon: FaDiscord },
  { id: "github", label: "GitHub", icon: FaGithub },
  { id: "telegram", label: "Telegram", icon: FaTelegram },
  { id: "behance", label: "Behance", icon: FaBehance },
  { id: "email", label: "Email", icon: FaEnvelope },
  { id: "website", label: "Website", icon: FaGlobe },
];

export const SOCIAL_PLATFORMS: { id: string; label: string; icon: IconType }[] = [
  ...PLATFORMS.filter((p) => {
    // A business profile is a place on Google Maps, not a page to follow.
    return p.id !== "google_business";
  }).map((p) => {
    return {
      id: p.id as string,
      label: BIO_LABELS[p.id] ?? p.name,
      icon: p.icon,
    };
  }),
  ...EXTRA_PLATFORMS,
];

/** The ids of older blocks. Mirrored in resources/views/bio/blocks/social_icons.blade.php. */
const LEGACY_ALIASES: Record<string, string> = {
  twitter: "x",
};

/** The background of each platform's icon in the editor. */
const TILES: Record<string, string> = {
  instagram: "bg-linear-to-tr from-amber-400 via-pink-500 to-violet-600",
  facebook: "bg-[#1877F2]",
  linkedin: "bg-[#0A66C2]",
  youtube: "bg-[#FF0000]",
  pinterest: "bg-[#E60023]",
  twitch: "bg-[#9146FF]",
  discord: "bg-[#5865F2]",
  telegram: "bg-[#229ED9]",
  behance: "bg-[#1769FF]",
  email: "bg-sky-600",
  website: "bg-slate-500",
};

function findPlatform(platform: string) {
  const id = LEGACY_ALIASES[platform] ?? platform;

  return SOCIAL_PLATFORMS.find((p) => {
    return p.id === id;
  });
}

export function platformIcon(platform: string): IconType {
  return findPlatform(platform)?.icon ?? FaGlobe;
}

export function platformLabel(platform: string): string {
  return findPlatform(platform)?.label ?? platform;
}

/** The classes of the platform's colour. The brands without one are black. */
export function platformTile(platform: string): string {
  const known = findPlatform(platform);

  return known ? (TILES[known.id] ?? "bg-black dark:bg-neutral-700") : TILES.website;
}
