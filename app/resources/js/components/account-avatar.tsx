import { Avatar, AvatarFallback, AvatarImage } from "@zilfu/design/avatar";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { platformNetworkName } from "@/shared/platforms/registry";
import { useSocials } from "@/shared/platforms/use-socials";

export type AccountAvatarSize = "2xs" | "xs" | "sm" | "md" | "lg" | "xl";

/** The avatar's sizes, each with a badge that fits it. */
const SIZES: Record<
  AccountAvatarSize,
  { root: string; badge: string; icon: string; fallback: string }
> = {
  "2xs": {
    root: "size-[18px]",
    badge: "-right-0.5 -bottom-0.5 size-3 rounded-[0.25rem]",
    icon: "size-[7px]",
    fallback: "text-[9px]",
  },
  xs: {
    root: "size-6",
    badge: "-right-0.5 -bottom-0.5 size-3.5 rounded-[0.3rem]",
    icon: "size-2",
    fallback: "text-[10px]",
  },
  sm: {
    root: "size-7",
    badge: "-right-0.5 -bottom-0.5 size-4 rounded-[0.35rem]",
    icon: "size-2.5",
    fallback: "text-[11px]",
  },
  md: {
    root: "size-8",
    badge: "-right-0.5 -bottom-0.5 size-4.5 rounded-[0.4rem]",
    icon: "size-3",
    fallback: "text-xs",
  },
  lg: {
    root: "size-10",
    badge: "-right-1 -bottom-1 size-5.5 rounded-[0.5rem]",
    icon: "size-3.5",
    fallback: "text-sm",
  },
  xl: {
    root: "size-12",
    badge: "-right-1 -bottom-1 size-6.5 rounded-[0.6rem]",
    icon: "size-4",
    fallback: "text-base",
  },
};

/** An account's avatar, with the badge of its social network. */
export function AccountAvatar({
  social,
  src,
  name,
  size = "md",
  announceNetwork = false,
  className,
  children,
}: {
  /** The social network. An unknown one gets no badge. */
  social?: string | null;
  src?: string | null;
  /** The name the initial is taken from. */
  name?: string | null;
  size?: AccountAvatarSize;
  /**
   * Whether screen readers hear the name and the network. Only needed where no text
   * nearby says them.
   */
  announceNetwork?: boolean;
  className?: string;
  /** More overlays, such as a status dot. */
  children?: ReactNode;
}) {
  const { socials } = useSocials();

  const platform = social
    ? socials.find((s) => {
        return s.id === social;
      })
    : undefined;

  const Icon = platform?.icon;
  const sizes = SIZES[size];

  return (
    <span
      data-slot="account-avatar"
      data-size={size}
      className={cn("relative inline-flex shrink-0", sizes.root, className)}
    >
      <Avatar className="size-full">
        {src && <AvatarImage src={src} alt="" />}
        <AvatarFallback className={sizes.fallback}>
          {(name ?? "").trim().charAt(0).toUpperCase() || "?"}
        </AvatarFallback>
      </Avatar>
      {Icon && (
        <span
          aria-hidden
          data-slot="account-avatar-badge"
          className={cn(
            "absolute z-10 flex items-center justify-center bg-card shadow-xs ring-1 ring-black/10 dark:ring-white/15",
            sizes.badge,
          )}
        >
          <Icon className={cn(sizes.icon, platform?.color)} />
        </span>
      )}
      {announceNetwork && (
        <span className="sr-only">
          {name ?? "Account"}
          {social ? ` on ${platformNetworkName(social)}` : ""}
        </span>
      )}
      {children}
    </span>
  );
}
