export const tools = [
  {
    slug: "character-counter",
    name: "Character Counter",
    summary: "One post against eight networks' limits, with X's rules for links and emoji.",
  },
  {
    slug: "instagram-font-generator",
    name: "Instagram Font Generator",
    summary: "Plain text in, 22 styles out. For bios, captions and comments.",
  },
  {
    slug: "instagram-line-break-generator",
    name: "Instagram Line Break Generator",
    summary: "Keep the space in your caption after you paste it.",
  },
  {
    slug: "engagement-rate-calculator",
    name: "Engagement Rate Calculator",
    summary: "By followers, reach or impressions, and whether the number is any good.",
  },
  {
    slug: "hashtag-counter",
    name: "Hashtag Counter",
    summary: "Counts them, finds the doubles and warns you above Instagram's five.",
  },
  {
    slug: "thread-splitter",
    name: "Thread Splitter",
    summary: "A long text, cut into a thread for X or Threads at the right places.",
  },
  {
    slug: "utm-builder",
    name: "UTM Builder",
    summary: "Links your analytics can read, with presets for the usual places.",
  },
  {
    slug: "social-media-image-sizes",
    name: "Social Media Image Sizes",
    summary: "Every post, story, profile and cover size for eight networks.",
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    summary: "One picture, every size. It never leaves your browser.",
  },
  {
    slug: "instagram-grid-maker",
    name: "Instagram Grid Maker",
    summary: "One photo across your whole profile, numbered in posting order.",
  },
] as const;

export type ToolSlug = (typeof tools)[number]["slug"];
