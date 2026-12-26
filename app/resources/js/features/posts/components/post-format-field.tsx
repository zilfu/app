import { Field, FieldLabel } from "@zilfu/design/field";
import { ToggleGroup, ToggleGroupItem } from "@zilfu/design/toggle-group";
import { CircleDashedIcon, SquareIcon } from "lucide-react";

export type PostFormat = "post" | "story";

/** Chooses between a post and a Story, for the accounts that have both. */
export function PostFormatField({
  value,
  onChange,
  networks,
  cancelsComment = false,
}: {
  /** Null when the accounts don't all have the same format. */
  value: PostFormat | null;
  onChange: (format: PostFormat) => void;
  /** The networks the choice applies to, such as "Instagram and Facebook". */
  networks: string;
  /** Whether saving a Story cancels the follow-up comment that the post has. */
  cancelsComment?: boolean;
}) {
  return (
    <Field>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FieldLabel>Publish on {networks} as</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label={`Publish on ${networks} as`}
          value={value ?? ""}
          onValueChange={(next) => {
            // Pressing the chosen format again sends an empty value.
            if (next === "post" || next === "story") {
              onChange(next);
            }
          }}
        >
          <ToggleGroupItem value="post">
            <SquareIcon />
            Post
          </ToggleGroupItem>
          <ToggleGroupItem value="story">
            <CircleDashedIcon />
            Story
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      {value === "story" && (
        <p className="text-xs text-muted-foreground">
          A Story shows one image or video, up to 60 seconds long, for 24 hours. Your text is not
          shown on it, and it can't have a follow-up comment.
          {cancelsComment && " Saving cancels the comment this post has now."}
        </p>
      )}
      {value === null && (
        <p className="text-xs text-muted-foreground">
          Your accounts are set differently. Open one on the right to see its own.
        </p>
      )}
    </Field>
  );
}
