import { redirect } from "react-router";
import { appUrl } from "../data/docs";
import type { Route } from "./+types/redirect";

/** The pages we removed or moved to the app, with the page that replaces each. */
export const redirects: Record<string, string> = {
  "/affiliates": "/",
  "/best-buffer-alternatives": "/blog/best-buffer-alternatives",
  "/best-social-media-scheduler-with-approval-workflow": "/blog/social-media-approval-tool",
  "/blog/b2b-social-media-strategy": "/for/business",
  "/blog/best-free-social-media-scheduling-tools": "/blog/open-source-social-media-scheduler",
  "/blog/best-social-media-scheduling-tools": "/blog/social-media-automation-tools",
  "/blog/best-time-to-post-on-facebook-and-instagram": "/blog/best-time-to-post-on-social-media",
  "/blog/content-repurposing-strategy-social-media":
    "/blog/how-to-post-to-multiple-social-media-accounts-at-once",
  "/blog/ecommerce-social-media-strategy": "/for/business",
  "/blog/evergreen-content-social-media": "/features/scheduling",
  "/blog/how-many-hashtags-on-instagram": "/tools/hashtag-counter",
  "/blog/how-often-to-post-on-social-media": "/blog/best-time-to-post-on-social-media",
  "/blog/how-to-add-line-breaks-instagram-captions": "/tools/instagram-line-break-generator",
  "/blog/how-to-calculate-engagement-rate": "/tools/engagement-rate-calculator",
  "/blog/how-to-make-a-link-in-bio-page": "/features/link-in-bio",
  "/blog/how-to-schedule-instagram-posts": "/blog/automate-instagram-posting",
  "/blog/how-to-schedule-social-media-posts": "/features/scheduling",
  "/blog/how-to-schedule-social-media-posts-with-ai":
    "/blog/how-to-schedule-social-media-posts-with-claude-code",
  "/blog/how-to-write-social-media-captions": "/tools/character-counter",
  "/blog/instagram-fonts-copy-paste": "/tools/instagram-font-generator",
  "/blog/social-media-approval-workflow": "/blog/social-media-approval-tool",
  "/blog/social-media-content-calendar": "/features/scheduling",
  "/blog/social-media-engagement-strategy": "/features/inbox",
  "/blog/social-media-scheduling-guide": "/features/scheduling",
  "/blog/social-media-scheduling-tools-for-agencies": "/for/agencies",
  "/blog/utm-tracking-social-media": "/tools/utm-builder",
  "/creators": "/",
  "/posts": appUrl("/posts"),
  "/signup": appUrl("/signup"),
  "/tools/best-time-to-post": "/blog/best-time-to-post-on-social-media",
  "/tools/best-time-to-post/facebook": "/blog/best-time-to-post-on-facebook",
  "/tools/best-time-to-post/instagram": "/blog/best-time-to-post-on-instagram",
  "/tools/best-time-to-post/linkedin": "/blog/best-time-to-post-on-linkedin",
  "/tools/best-time-to-post/pinterest": "/blog/best-time-to-post-on-pinterest",
  "/tools/best-time-to-post/threads": "/blog/best-time-to-post-on-threads",
  "/tools/best-time-to-post/tiktok": "/blog/best-time-to-post-on-tiktok",
  "/tools/best-time-to-post/x": "/blog/best-time-to-post-on-x-twitter",
};

export function loader({ request }: Route.LoaderArgs) {
  const { pathname, search } = new URL(request.url);
  const target = redirects[pathname.replace(/\/+$/, "")];

  if (!target) {
    throw new Response("Page not found", { status: 404 });
  }

  // Permanent, so search engines move the ranking to the new page.
  return redirect(target + search, 301);
}
