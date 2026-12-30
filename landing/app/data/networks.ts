import type { IconType } from "react-icons";
import {
  FaBluesky,
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaPinterest,
  FaThreads,
  FaTiktok,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

export type NetworkKey =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "linkedin"
  | "facebook"
  | "pinterest"
  | "threads"
  | "x"
  | "bluesky";

export type Network = {
  key: NetworkKey;
  name: string;
  icon: IconType;
  color: string;
  to: string;
  formats: string;
};

export const networks: Network[] = [
  {
    key: "instagram",
    name: "Instagram",
    icon: FaInstagram,
    color: "#d6286f",
    to: "/channels/instagram",
    formats: "Reels, Stories, carousels",
  },
  {
    key: "tiktok",
    name: "TikTok",
    icon: FaTiktok,
    color: "#0b1016",
    to: "/channels/tiktok",
    formats: "Videos, photo carousels",
  },
  {
    key: "youtube",
    name: "YouTube",
    icon: FaYoutube,
    color: "#f00",
    to: "/channels/youtube",
    formats: "Videos and Shorts",
  },
  {
    key: "linkedin",
    name: "LinkedIn",
    icon: FaLinkedin,
    color: "#0a66c2",
    to: "/channels/linkedin",
    formats: "Profiles, company pages",
  },
  {
    key: "facebook",
    name: "Facebook",
    icon: FaFacebook,
    color: "#0866ff",
    to: "/channels/facebook",
    formats: "Pages, Reels, Stories",
  },
  {
    key: "pinterest",
    name: "Pinterest",
    icon: FaPinterest,
    color: "#d5001f",
    to: "/channels/pinterest",
    formats: "Image and video pins",
  },
  {
    key: "threads",
    name: "Threads",
    icon: FaThreads,
    color: "#0b1016",
    to: "/channels/threads",
    formats: "Posts, photos, carousels",
  },
  {
    key: "x",
    name: "X",
    icon: FaXTwitter,
    color: "#0b1016",
    to: "/channels/x",
    formats: "Posts, images, video",
  },
  {
    key: "bluesky",
    name: "Bluesky",
    icon: FaBluesky,
    color: "#0085ff",
    to: "/channels/bluesky",
    formats: "Posts, images, link cards",
  },
];

export function network(key: NetworkKey): Network {
  return networks.find((item) => {
    return item.key === key;
  })!;
}
