import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@zilfu/design/collapsible";
import { CheckIcon, ChevronRightIcon, CircleAlertIcon } from "lucide-react";
import { describeSteps, type ToolPart } from "../domain/activity";

/** More than this many steps fold away behind a count. */
const SHOWN = 2;

const ROW = "flex items-center gap-2 text-xs text-muted-foreground";

/** The tools one stretch of an answer ran, kept quiet because the answer is the point. */
export function AssistantSteps({ parts, settled }: { parts: ToolPart[]; settled: boolean }) {
  const { done, problems } = describeSteps(parts, settled);

  const steps = done.map((text) => {
    return (
      <li key={text} className={ROW}>
        <CheckIcon aria-hidden className="size-3.5 shrink-0" />
        {text}
      </li>
    );
  });

  if (done.length === 0 && problems.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {done.length > SHOWN ? (
        <Collapsible>
          <CollapsibleTrigger
            className={`${ROW} group/steps cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring`}
          >
            <ChevronRightIcon
              aria-hidden
              className="size-3.5 shrink-0 transition-transform group-data-[state=open]/steps:rotate-90 motion-reduce:transition-none"
            />
            {done.length} steps done
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="flex flex-col gap-1.5 pt-1.5">{steps}</ul>
          </CollapsibleContent>
        </Collapsible>
      ) : (
        steps.length > 0 && <ul className="flex flex-col gap-1.5">{steps}</ul>
      )}

      {problems.map((text) => {
        return (
          <p key={text} className={ROW}>
            <CircleAlertIcon aria-hidden className="size-3.5 shrink-0" />
            {text}
          </p>
        );
      })}
    </div>
  );
}
