import { Avatar, AvatarFallback } from "@zilfu/design/avatar";
import { MailIcon } from "lucide-react";
import { useInitials } from "@/shared/hooks/use-initials";
import { cn } from "@/shared/lib/utils";

/** People take turns, so that a list of them is easy to scan. */
const TILES = [
  "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
];

export function PersonAvatar({
  id,
  name,
  className,
}: {
  id: number;
  name: string;
  className?: string;
}) {
  return (
    <Avatar aria-hidden="true" size="lg" className={className}>
      <AvatarFallback className={cn("text-sm", TILES[id % TILES.length])}>
        {useInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

/** For someone who has not joined yet. */
export function InvitedAvatar({ className }: { className?: string }) {
  return (
    <Avatar aria-hidden="true" size="lg" className={className}>
      <AvatarFallback>
        <MailIcon className="size-4.5" />
      </AvatarFallback>
    </Avatar>
  );
}
