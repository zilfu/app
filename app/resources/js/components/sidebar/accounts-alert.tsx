import { Link } from "@inertiajs/react";
import { TriangleAlertIcon } from "lucide-react";
import { useAccountAlert } from "@/shared/hooks/use-account-alert";
import { cn } from "@/shared/lib/utils";

/** The warning about accounts that need attention. */
export function AccountsAlert({ className }: { className?: string }) {
  const alert = useAccountAlert();

  if (!alert) {
    return null;
  }

  return (
    <Link
      href="/settings/accounts"
      className={cn(
        "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs leading-4 transition-colors",
        alert.tone === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15"
          : "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-400",
        className,
      )}
    >
      <TriangleAlertIcon className="mt-px size-3.5 shrink-0" />
      <span className="min-w-0">
        <span className="block font-medium">{alert.summary}.</span>
        <span className="block underline underline-offset-2 opacity-80">Fix now</span>
      </span>
    </Link>
  );
}
