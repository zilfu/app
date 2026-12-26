import { Link, router } from "@inertiajs/react";
import { Avatar, AvatarFallback } from "@zilfu/design/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@zilfu/design/dropdown-menu";
import { SidebarSwitcher, useSidebar } from "@zilfu/design/sidebar";
import { toggleVariants } from "@zilfu/design/toggle";
import {
  Compass,
  Cookie,
  LogOut,
  Monitor,
  Moon,
  ShieldIcon,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { useAppearance } from "@/shared/hooks/use-appearance";
import type { Appearance } from "@/shared/hooks/use-appearance";
import { useInitials } from "@/shared/hooks/use-initials";
import { useProductTour } from "@/shared/hooks/use-product-tour";
import { useSession } from "@/shared/hooks/use-session";
import { cn } from "@/shared/lib/utils";
import { asksForConsent, telemetry } from "@/telemetry";

const THEMES: { value: Appearance; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function NavUser() {
  const { isMobile } = useSidebar();
  const { user } = useSession();
  const initials = useInitials(user?.name ?? "");
  const [appearance, setAppearance] = useAppearance();
  const { start: startTour } = useProductTour();

  if (!user) {
    return null;
  }

  const eyebrow = "eyebrow px-2 pt-2 pb-1 text-muted-foreground";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarSwitcher>
          <Avatar>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left leading-tight">
            <span className="truncate text-sm font-semibold">{user.name}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </div>
        </SidebarSwitcher>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-(--radix-dropdown-menu-trigger-width) min-w-64"
        side={isMobile ? "bottom" : "right"}
        align="end"
        sideOffset={4}
      >
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-2 text-left">
            <Avatar>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 leading-tight">
              <span className="truncate text-sm font-semibold text-foreground">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {/** Menu items, so the arrow keys reach them. preventDefault() keeps the menu open. */}
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <span className="text-sm text-muted-foreground">Theme</span>
          {/* A real ToggleGroup would interfere with the menu's arrow keys. */}
          <div
            role="group"
            aria-label="Theme"
            className="flex items-center rounded-[7px] shadow-ledge"
          >
            {THEMES.map((theme) => {
              return (
                <DropdownMenuItem
                  key={theme.value}
                  role="menuitemradio"
                  aria-checked={appearance === theme.value}
                  aria-label={theme.label}
                  title={theme.label}
                  onSelect={(event) => {
                    event.preventDefault();
                    setAppearance(theme.value);
                  }}
                  data-state={appearance === theme.value ? "on" : "off"}
                  className={cn(
                    toggleVariants({ variant: "outline" }),
                    "rounded-none px-2 py-0 shadow-none! not-first:border-l-0 first:rounded-l-[7px] last:rounded-r-[7px]",
                    // Menu items take focus on hover, so style that as a hover.
                    "focus:bg-[color-mix(in_oklch,var(--card),var(--foreground)_4%)] focus:text-foreground data-[state=on]:focus:bg-[color-mix(in_oklch,var(--card),var(--foreground)_9%)]",
                  )}
                >
                  <theme.icon className="size-3.5 text-current" />
                </DropdownMenuItem>
              );
            })}
          </div>
        </div>
        {user.is_admin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className={eyebrow}>Admin</DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link href="/backoffice">
                <ShieldIcon />
                Backoffice
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        {/* The tour points at the sidebar, which phones don't show. */}
        {!isMobile && (
          <DropdownMenuItem
            className="text-muted-foreground"
            onClick={() => {
              return startTour();
            }}
          >
            <Compass />
            Take the tour
          </DropdownMenuItem>
        )}
        {asksForConsent && (
          <DropdownMenuItem
            className="text-muted-foreground"
            onClick={() => {
              return telemetry.openSettings();
            }}
          >
            <Cookie />
            Cookie settings
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="text-muted-foreground focus:bg-destructive/10 focus:text-destructive focus:**:text-destructive"
          onClick={() => {
            return router.post("/signout");
          }}
        >
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
