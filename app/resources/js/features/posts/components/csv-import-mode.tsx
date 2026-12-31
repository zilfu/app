import { RadioGroup, RadioGroupItem } from "@zilfu/design/radio-group";
import { useId } from "react";
import { cn } from "@/shared/lib/utils";

/** Asks whether the posts go out at their time or wait as drafts. */
export function CsvImportMode({
  asDrafts,
  canPublish,
  onChange,
}: {
  asDrafts: boolean;
  canPublish: boolean;
  onChange: (asDrafts: boolean) => void;
}) {
  const id = useId();

  const options = [
    canPublish
      ? {
          value: "schedule",
          label: "Schedule the posts",
          description:
            "They go out at their time. Delete them in your old tool first, or they are published twice.",
        }
      : {
          value: "schedule",
          label: "Send the posts for approval",
          description: "They go out at their time once someone approves them.",
        },
    {
      value: "drafts",
      label: "Save everything as drafts",
      description: "Nothing goes out. You schedule each post from the calendar.",
    },
  ];

  const value = asDrafts ? "drafts" : "schedule";

  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => {
        return onChange(next === "drafts");
      }}
      aria-label="What to do with the posts"
      className="gap-0 divide-y overflow-hidden rounded-xl border bg-card"
    >
      {options.map((option) => {
        return (
          <label
            key={option.value}
            htmlFor={`${id}-${option.value}`}
            className={cn(
              "flex cursor-pointer items-start gap-3 px-3.5 py-3 transition-colors",
              value === option.value ? "bg-primary/5" : "hover:bg-muted/50",
            )}
          >
            <RadioGroupItem
              value={option.value}
              id={`${id}-${option.value}`}
              aria-describedby={`${id}-${option.value}-description`}
              aria-label={option.label}
              className="mt-0.5"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium">{option.label}</span>
              <span
                id={`${id}-${option.value}-description`}
                className="text-[0.8125rem] leading-snug text-muted-foreground"
              >
                {option.description}
              </span>
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
