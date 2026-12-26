import { Card, CardContent } from "@zilfu/design/card";
import { cn } from "@/shared/lib/utils";

/** A card with a figure. `tone` is only for a problem, such as a full quota. */
export function UserStatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "destructive";
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-0.5">
        <span
          className={cn(
            "text-2xl font-semibold tabular-nums",
            tone === "destructive" && "text-destructive",
          )}
        >
          {value}
        </span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </CardContent>
    </Card>
  );
}
