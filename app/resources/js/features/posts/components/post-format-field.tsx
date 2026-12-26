import { Field, FieldDescription, FieldLabel } from "@zilfu/design/field";
import { ToggleGroup, ToggleGroupItem } from "@zilfu/design/toggle-group";
import { CircleDashedIcon, SquareIcon } from "lucide-react";
import { STORY_POST_TYPE } from "@/shared/lib/stories";

/** Chooses between a post and a Story, for an account that has both. */
export function PostFormatField({
  network,
  postType,
  onChange,
  cancelsComment = false,
}: {
  /** The name of the account's network, such as "Instagram". */
  network: string;
  postType: string;
  onChange: (postType: string) => void;
  /** Whether saving a Story cancels the follow-up comment that the post has. */
  cancelsComment?: boolean;
}) {
  const story = postType === STORY_POST_TYPE;

  return (
    <Field>
      <FieldLabel>Publish on {network} as</FieldLabel>
      <ToggleGroup
        type="single"
        variant="outline"
        className="w-full"
        aria-label={`Publish on ${network} as`}
        value={story ? "story" : "post"}
        onValueChange={(next) => {
          // Pressing the chosen format again sends an empty value.
          if (next) {
            onChange(next === "story" ? STORY_POST_TYPE : "");
          }
        }}
      >
        <ToggleGroupItem value="post" className="flex-1">
          <SquareIcon />
          Post
        </ToggleGroupItem>
        <ToggleGroupItem value="story" className="flex-1">
          <CircleDashedIcon />
          Story
        </ToggleGroupItem>
      </ToggleGroup>
      {story && cancelsComment && (
        <FieldDescription>Saving cancels the comment this post has now.</FieldDescription>
      )}
    </Field>
  );
}
