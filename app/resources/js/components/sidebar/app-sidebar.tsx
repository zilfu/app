import { router, usePage } from "@inertiajs/react";
import { NavList } from "@zilfu/design/nav";
import { Sidebar, SidebarFooter, useSidebar } from "@zilfu/design/sidebar";
import {
  BarChart3Icon,
  ClipboardCheckIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LinkIcon,
  MessagesSquareIcon,
  SparklesIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { NavAiAgents } from "@/components/sidebar/nav-ai-agents";
import { NavCreatePost } from "@/components/sidebar/nav-create-post";
import { NavFeedback } from "@/components/sidebar/nav-feedback";
import { NavMain } from "@/components/sidebar/nav-main";
import type { NavGroup, NavItem } from "@/components/sidebar/nav-main";
import { NavSettings } from "@/components/sidebar/nav-settings";
import { NavSupport } from "@/components/sidebar/nav-support";
import { NavUser } from "@/components/sidebar/nav-user";
import { SidebarAccountsPanel } from "@/components/sidebar/sidebar-accounts-panel";
import { SidebarTrialCard } from "@/components/sidebar/sidebar-trial-card";
import { SpaceSwitcher } from "@/components/sidebar/space-switcher";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { useStorage } from "@/shared/hooks/use-storage";

export function AppSidebar({ className, ...props }: React.ComponentProps<typeof Sidebar>) {
  const page = usePage();

  const { approval_waiting, failed_posts, features, inbox_unanswered, sidebar_accounts } =
    page.props;

  const { setOpenMobile } = useSidebar();
  const { isReadOnly, canManageAccounts, canApprove, canEdit, canManageContent } = usePermissions();

  useEffect(() => {
    return router.on("navigate", () => {
      return setOpenMobile(false);
    });
  }, [setOpenMobile]);

  // Link straight to the tab the calendar needs, so that it doesn't load twice.
  const [postsView] = useStorage<string>("posts:view", "calendar");
  // A reviewer can only approve, so send them to the approvals.
  const isReviewer = canApprove && !canManageContent;
  const postsUrl = postsView === "calendar" ? "/posts?tab=all" : "/posts";

  const groups = useMemo<NavGroup[]>(() => {
    // The calendar doesn't make failed posts stand out, so link to the list of them.
    const postsAction: NavItem["action"] = failed_posts
      ? {
          url: "/posts?tab=errors&view=table",
          icon: TriangleAlertIcon,
          label: "Review posts that failed to publish",
        }
      : undefined;

    const dashboard: NavItem = {
      title: "Dashboard",
      url: "/dashboard",
      icon: LayoutDashboardIcon,
    };

    if (isReadOnly) {
      return [
        {
          items: [
            dashboard,
            {
              title: "Posts",
              url: postsUrl,
              icon: FileTextIcon,
              action: postsAction,
              tour: "nav-posts",
            },
            { title: "Analytics", url: "/analytics", icon: BarChart3Icon, tour: "nav-analytics" },
          ],
        },
      ];
    }

    const loopItems: NavItem[] = [
      dashboard,
      ...(!isReviewer
        ? [
            {
              title: "Posts",
              url: postsUrl,
              icon: FileTextIcon,
              alsoActiveUnder: ["/posts/import"],
              action: postsAction,
              tour: "nav-posts",
            },
          ]
        : []),
      ...(canApprove || canManageContent
        ? [
            {
              title: "Approvals",
              url: "/approvals",
              icon: ClipboardCheckIcon,
              count: approval_waiting,
              countNoun: "waiting for approval",
              matchPrefix: true,
            },
          ]
        : []),
      ...(canEdit
        ? [
            {
              title: "Inbox",
              url: "/inbox",
              icon: MessagesSquareIcon,
              count: inbox_unanswered,
              countNoun: "waiting on a reply",
              tour: "nav-inbox",
            },
          ]
        : []),
      { title: "Analytics", url: "/analytics", icon: BarChart3Icon, tour: "nav-analytics" },
      ...(canEdit ? [{ title: "Link in Bio", url: "/bio", icon: LinkIcon }] : []),
      // Listed even when the server has no AI key, because the page explains how to add
      // one.
      ...(features?.assistant
        ? [{ title: "Assistant", url: "/assistant", icon: SparklesIcon }]
        : []),
    ];

    return [{ items: loopItems }];
  }, [
    approval_waiting,
    canApprove,
    canEdit,
    canManageContent,
    failed_posts,
    features?.assistant,
    inbox_unanswered,
    isReadOnly,
    isReviewer,
    postsUrl,
  ]);

  return (
    <Sidebar collapsible="offcanvas" variant="floating" className={className} {...props}>
      <SidebarAccountsPanel
        accounts={sidebar_accounts}
        canManageAccounts={canManageAccounts}
        header={<SpaceSwitcher />}
        navigation={
          <>
            <NavCreatePost />
            <nav aria-label="Workspace menu" className="flex flex-col gap-0.5">
              <NavMain groups={groups} />
              <NavList className="px-2">
                <NavAiAgents />
                <NavSettings />
              </NavList>
            </nav>
          </>
        }
        postsUrl={postsUrl}
      />
      <SidebarFooter className="shrink-0 p-2 pt-2">
        <SidebarTrialCard />
        <nav aria-label="Contextual support">
          <NavList>
            <NavSupport />
            <NavFeedback />
          </NavList>
        </nav>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
