export type TourStep = {
  /** The element to point at, by its `data-tour` value. */
  target: string;
  title: string;
  body: string;
  /** The side of the target the card opens on. */
  side: "right" | "bottom";
  align?: "start" | "center" | "end";
  /** The link to click first, when the target is on another page. */
  via?: string;
};

/** The steps of the tour. The ones without a target on the page are skipped. */
export const TOUR_STEPS: TourStep[] = [
  {
    target: "connect",
    title: "Connect your accounts",
    body: "Add the profiles you post to. They show up in this list, and clicking one filters your posts to it.",
    side: "right",
  },
  {
    target: "new-post",
    title: "Write a post",
    body: "Write it once, pick the accounts, then publish now or schedule it. Press C on any page to start one.",
    side: "right",
  },
  {
    target: "posts-view",
    title: "See what's scheduled",
    body: "Your posts on a calendar, a feed or a table. In the calendar, drag a post to another day to move it.",
    side: "bottom",
    align: "end",
    via: "nav-posts",
  },
  {
    target: "nav-inbox",
    title: "Reply to comments",
    body: "Comments on your Instagram, Facebook and Threads posts land here, so you can answer without opening each app.",
    side: "right",
    via: "nav-inbox",
  },
  {
    target: "nav-analytics",
    title: "Track what works",
    body: "Followers, engagement and per-post numbers for each account. Share the report as a link or export it.",
    side: "right",
    via: "nav-analytics",
  },
  {
    target: "nav-ai-agents",
    title: "Work from your AI assistant",
    body: "Connect Claude, ChatGPT or a coding agent, and ask it to plan, write and schedule posts for you.",
    side: "right",
    via: "nav-ai-agents",
  },
  {
    target: "settings",
    title: "Settings",
    body: "Manage your accounts, posting times, team and plan, and find your API key.",
    side: "right",
  },
];
