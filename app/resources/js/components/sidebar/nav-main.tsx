import { Link, usePage } from "@inertiajs/react";
import { NavAction, NavBadge, NavItem as NavRow, NavList, NavListItem } from "@zilfu/design/nav";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  external?: boolean;
  /** A button at the end of the row. Its `label` is all that a screen reader hears. */
  action?: { url: string; icon: LucideIcon; label: string };
  /** The number in the badge. Nothing is shown for 0. */
  count?: number;
  /** What the number counts, for screen readers. */
  countNoun?: string;
  /** Whether pages below this URL highlight the row too. */
  matchPrefix?: boolean;
  /** Other URLs that highlight the row, along with the pages below them. */
  alsoActiveUnder?: string[];
  /** The id the product tour uses to find the row. */
  tour?: string;
}

export interface NavGroup {
  items: NavItem[];
}

interface Props {
  groups: NavGroup[];
}

/** Determine if the row links to the current page. */
function isItemActive(item: NavItem, path: string): boolean {
  if (item.external) {
    return false;
  }

  const url = item.url.split("?")[0];

  // Stop at a slash, so that /users doesn't match /users-archive.
  const under = (prefix: string) => {
    return path === prefix || path.startsWith(`${prefix}/`);
  };

  return (item.matchPrefix ? under(url) : path === url) || (item.alsoActiveUnder ?? []).some(under);
}

export function NavMain({ groups }: Props) {
  const { url } = usePage();
  const path = url.split("?")[0];

  const items = groups.flatMap((group) => {
    return group.items;
  });

  return (
    <NavList className="px-2">
      {items.map((item) => {
        const count = item.count ?? 0;

        // The badge is hidden from screen readers, so the name carries the number.
        const suffix = count > 0 ? `${count} ${item.countNoun}` : undefined;
        const label = suffix ? `${item.title} — ${suffix}` : item.title;

        const contents = (
          <>
            <item.icon />
            <span>{item.title}</span>
            {count > 0 && <NavBadge>{count > 99 ? "99+" : count}</NavBadge>}
          </>
        );

        return (
          <NavListItem key={`${item.title}-${item.url}`}>
            <NavRow asChild active={isItemActive(item, path)}>
              {item.external ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={suffix ? label : undefined}
                >
                  {contents}
                </a>
              ) : (
                <Link href={item.url} aria-label={suffix ? label : undefined} data-tour={item.tour}>
                  {contents}
                </Link>
              )}
            </NavRow>
            {item.action && (
              <NavAction
                asChild
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Link
                  href={item.action.url}
                  aria-label={item.action.label}
                  title={item.action.label}
                >
                  <item.action.icon />
                </Link>
              </NavAction>
            )}
          </NavListItem>
        );
      })}
    </NavList>
  );
}
