export type NavItem = { label: string; to: string; blurb: string };

export const productPages: NavItem[] = [
  { label: "Scheduling", to: "/features/scheduling", blurb: "One calendar for every account" },
  { label: "Approvals", to: "/features/approvals", blurb: "Clients say yes from a link" },
  { label: "Social inbox", to: "/features/inbox", blurb: "Answer comments in one place" },
  { label: "Analytics", to: "/features/analytics", blurb: "Numbers and client reports" },
  { label: "AI assistant", to: "/features/ai-assistant", blurb: "Let Claude plan the week" },
  { label: "Team and roles", to: "/features/team", blurb: "Everyone in, nobody billed" },
  { label: "Link in bio", to: "/features/link-in-bio", blurb: "A page behind your one link" },
  { label: "First comment", to: "/features/first-comment", blurb: "The link, posted for you" },
  { label: "Multiple accounts", to: "/features/multiple-accounts", blurb: "Five Instagrams? Fine" },
  { label: "Client links", to: "/features/client-links", blurb: "Connect without passwords" },
  { label: "API and webhooks", to: "/features/api", blurb: "On every plan" },
  { label: "CLI for agents", to: "/agents", blurb: "Sixteen commands" },
];

export const audiencePages: NavItem[] = [
  { label: "For businesses", to: "/for/business", blurb: "Post all week. Sit down once." },
  { label: "For agencies", to: "/for/agencies", blurb: "A workspace for every client" },
];

export const resourcePages: NavItem[] = [
  { label: "Compare", to: "/vs", blurb: "Zilfu next to 17 others" },
  { label: "Free tools", to: "/tools", blurb: "Counters, resizers, generators" },
  { label: "Blog", to: "/blog", blurb: "Prices, times and how-tos" },
  { label: "Docs", to: "/docs", blurb: "Set up in minutes" },
  { label: "Changelog", to: "/changelog", blurb: "What shipped lately" },
];
