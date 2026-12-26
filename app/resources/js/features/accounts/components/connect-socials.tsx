import { Link2 } from "lucide-react";
import { SocialConnectionGrid } from "@/components/social-connection-grid";
import { cn } from "@/shared/lib/utils";

interface ConnectSocialsProps {
  /** The path to return to after connecting. */
  redirectTo?: string;
  className?: string;
}

export function ConnectSocials({ redirectTo, className }: ConnectSocialsProps) {
  return <SocialConnectionGrid redirectTo={redirectTo} className={className} />;
}

/** The accounts page without any accounts. */
export function ConnectAccountsEmpty({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-3xl border border-border/60 bg-card", className)}>
      <div className="flex flex-col gap-6 p-8 sm:p-10">
        <div className="flex flex-col gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Link2 className="size-5" />
          </span>
          <h2 className="mt-2 text-lg font-semibold tracking-tight">Connect your first account</h2>
          <p className="max-w-md text-sm text-pretty text-muted-foreground">
            Every account you link lives here — one roster for all the accounts in this space.
          </p>
        </div>

        <ConnectSocials className="max-w-lg" />

        <p className="text-xs text-muted-foreground">
          Connecting takes under a minute. You can disconnect anytime.
        </p>
      </div>
    </div>
  );
}
