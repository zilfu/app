import { Link, usePage } from "@inertiajs/react";
import { NavAction, NavBadge, NavItem as NavRow, NavList, NavListItem } from "@zilfu/design/nav";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  external?: boolean;
  /**
   * Something wrong on this page, offered as a trailing button that links
   * straight to it. It sits outside the row's own link — nesting one anchor in
   * another is not valid — so `label` is its whole accessible name.
   */
  action?: { url: string; icon: LucideIcon; label: string };
  /** Outstanding work on this page, shown as a badge. Omitted or 0 renders nothing. */
  count?: number;
  /** Reads as "<title> — <n> <countNoun>" to assistive tech and in the tooltip. */
  countNoun?: string;
  /**
   * Keep the row lit on everything below its URL, not just the URL itself.
   * For sections whose detail pages nest under the index — a backoffice
   * organization at /backoffice/organizations/12 — where exact matching drops
   * the highlight the moment you follow a row into the thing it lists.
   */
  matchPrefix?: boolean;
  /**
   * Other URL trees this row owns, lit the same way as `matchPrefix`. For
   * detail pages reached from this row's list without nesting under its URL —
   * a backoffice organization, opened from a user, under /backoffice/organizations.
   */
  alsoActiveUnder?: string[];
  /** The row's `data-tour` id, for the product tour to point at and click. */
  tour?: string;
}

export interface NavGroup {
  items: NavItem[];
}

interface Props {
  groups: NavGroup[];
}

/** Whether `path` is the page this row points at. */
function isItemActive(item: NavItem, path: string): boolean {
  if (item.external) {
    return false;
  }

  const url = item.url.split("?")[0];

  // The boundary matters: without it /backoffice/organizations would also claim
  // a hypothetical /backoffice/organizations-archive.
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

        // The badge is aria-hidden, so the count reaches assistive tech by name.
        // Spelling it out beats an sr-only sibling: name concatenation trims
        // each text node, which would run the title into the number.
        const suffix = count > 0 ? `${count} ${item.countNoun}` : undefined;
        const label = suffix ? `${item.title} — ${suffix}` : item.title;

        const contents = (
          <>
            <item.icon />
            <span>{item.title}</span>
            {/* Capped at 99+: past that the exact figure stops meaning anything
                and the badge starts pushing the title around. */}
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
            {/* Its own link rather than a decoration on the row: the row goes
                where the row goes, and this goes straight to the problem. */}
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
