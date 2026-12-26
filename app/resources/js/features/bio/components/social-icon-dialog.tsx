import { Button } from "@zilfu/design/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@zilfu/design/dialog";
import { Field, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { Select } from "@zilfu/design/select";
import { useState } from "react";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { platformLabel, SOCIAL_PLATFORMS } from "../domain/social-platforms";
import { socialUrl } from "../domain/urls";
import type { SocialLink } from "../use-cases/use-save-social-links";
import type { SocialIcon } from "../use-cases/use-social-icons";

interface Props {
  /** The icon to edit, or a new one. */
  target: SocialIcon | "new" | null;
  onClose: () => void;
  onAdd: (link: SocialLink) => void;
  onSave: (id: number, url: string) => void;
}

export function SocialIconDialog({ target, ...props }: Props) {
  // Kept while the dialog closes, so that it doesn't empty as it fades out.
  const [shown, setShown] = useState(target);

  if (target && target !== shown) {
    setShown(target);
  }

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          props.onClose();
        }
      }}
    >
      <DialogContent>
        {shown && <IconForm icon={shown === "new" ? null : shown} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function IconForm({
  icon,
  onClose,
  onAdd,
  onSave,
}: Omit<Props, "target"> & { icon: SocialIcon | null }) {
  const [platform, setPlatform] = useState(icon?.platform ?? "website");
  const [text, setText] = useState(icon?.url.replace(/^mailto:/i, "") ?? "");
  const isEmail = platform === "email";

  const onSubmit = useFormSubmission(() => {
    if (!text.trim()) {
      return;
    }

    const url = socialUrl(platform, text);

    if (icon) {
      onSave(icon.id, url);
    } else {
      onAdd({ platform, url, account_id: null });
    }

    onClose();
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>
          {icon ? `Edit ${platformLabel(icon.platform)}` : "Add a social icon"}
        </DialogTitle>
      </DialogHeader>
      {!icon && (
        <Field>
          <FieldLabel>Platform</FieldLabel>
          <Select
            value={platform}
            onValueChange={setPlatform}
            aria-label="Platform"
            searchPlaceholder="Search platforms…"
            options={SOCIAL_PLATFORMS.map((option) => {
              return {
                value: option.id,
                label: option.label,
                icon: <option.icon className="size-4 text-muted-foreground" />,
              };
            })}
          />
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor="social-icon-url">{isEmail ? "Email address" : "Link"}</FieldLabel>
        <Input
          id="social-icon-url"
          type={isEmail ? "email" : "text"}
          inputMode={isEmail ? "email" : "url"}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={isEmail ? "you@example.com" : "https://example.com"}
          value={text}
          onChange={(e) => {
            return setText(e.target.value);
          }}
        />
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!text.trim()}>
          {icon ? "Save" : "Add icon"}
        </Button>
      </DialogFooter>
    </form>
  );
}
