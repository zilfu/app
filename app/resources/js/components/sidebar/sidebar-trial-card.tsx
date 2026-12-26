import { Button } from "@zilfu/design/button";
import { usePlanPicker } from "@/shared/hooks/use-plan-picker";
import { useTrialCountdown } from "@/shared/hooks/use-trial-countdown";

/** The days left in the free trial. Shown to the owner until they add a card. */
export function SidebarTrialCard() {
  const trial = useTrialCountdown();
  const { show } = usePlanPicker();

  if (!trial) {
    return null;
  }

  const lastDay = trial.days === 1;

  return (
    <div className="ml-2 flex items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/40 py-2 pr-2 pl-3">
      <p className="min-w-0 flex-1 text-xs font-medium text-sidebar-foreground">
        {lastDay ? "Trial ends today" : `Trial ends in ${trial.days} days`}
      </p>
      <Button
        size="sm"
        className="shrink-0"
        onClick={() => {
          return show();
        }}
      >
        Upgrade
      </Button>
    </div>
  );
}
