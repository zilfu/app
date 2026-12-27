import {
  FaFacebook,
  FaGoogle,
  FaInstagram,
  FaLinkedin,
  FaPinterest,
  FaThreads,
  FaTiktok,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import type { IconType } from "react-icons/lib";

/** The platform ids, as in the server's `Account.social`. */
export type PlatformId =
  | "threads"
  | "instagram"
  | "facebook"
  | "linkedin"
  | "tiktok"
  | "youtube"
  | "google_business"
  | "pinterest"
  | "x";

export interface Platform {
  id: PlatformId;
  /** The name when connecting, such as "Facebook Page". */
  name: string;
  /** The name in a sentence, such as "Facebook". Only set when it differs from `name`. */
  network?: string;
  icon: IconType;
  color: string;
  /**
   * The color for charts, which can't use Tailwind classes. Black brands get a gray that
   * works in both themes.
   */
  chartColor: string;
}

export const PLATFORMS: Platform[] = [
  {
    id: "threads",
    name: "Threads",
    icon: FaThreads,
    color: "text-foreground",
    chartColor: "#71717A",
  },
  {
    id: "instagram",
    name: "Instagram",
    icon: FaInstagram,
    color: "text-[#E4405F]",
    chartColor: "#E4405F",
  },
  {
    id: "facebook",
    name: "Facebook Page",
    network: "Facebook",
    icon: FaFacebook,
    color: "text-[#1877F2]",
    chartColor: "#1877F2",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    icon: FaLinkedin,
    color: "text-[#0A66C2]",
    chartColor: "#0A66C2",
  },
  {
    id: "tiktok",
    name: "TikTok",
    icon: FaTiktok,
    color: "text-foreground",
    chartColor: "#EE1D52",
  },
  {
    id: "youtube",
    name: "YouTube",
    icon: FaYoutube,
    color: "text-[#FF0000]",
    chartColor: "#FF0000",
  },
  {
    id: "google_business",
    name: "Google Business Profile",
    icon: FaGoogle,
    color: "text-[#4285F4]",
    chartColor: "#4285F4",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    icon: FaPinterest,
    color: "text-[#E60023]",
    chartColor: "#E60023",
  },
  {
    id: "x",
    name: "X",
    icon: FaXTwitter,
    color: "text-foreground",
    chartColor: "#71717A",
  },
];

/** Get a platform's chart color, or gray. */
export function platformChartColor(social: string | undefined): string {
  return (
    PLATFORMS.find((platform) => {
      return platform.id === social;
    })?.chartColor ?? "#71717A"
  );
}

/** Get the platform's name for a sentence. */
export function platformNetwork(platform: Platform): string {
  return platform.network ?? platform.name;
}

/** Get a platform's name from its id, or the id when it is unknown. */
export function platformNetworkName(social: string): string {
  const platform = PLATFORMS.find((p) => {
    return p.id === social;
  });

  return platform ? platformNetwork(platform) : social;
}
