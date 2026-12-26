import { Button } from "@zilfu/design/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@zilfu/design/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { Textarea } from "@zilfu/design/textarea";
import { ToggleGroup, ToggleGroupItem } from "@zilfu/design/toggle-group";
import { ImageIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { ComponentProps } from "react";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import {
  type BlockContent,
  blockType,
  completeUrls,
  type ContentBlockType,
  EMPTY_CONTENT,
  isComplete,
} from "../domain/blocks";
import { withScheme } from "../domain/urls";
import type { BioBlock } from "../types";
import { useSaveBioBlock } from "../use-cases/use-save-bio-block";
import { useUploadBioBlockImage } from "../use-cases/use-upload-bio-block-image";

/** What the dialog is open for: a new block, or one that exists. */
export type BlockTarget =
  | { type: ContentBlockType; block: null }
  | { type: ContentBlockType; block: BioBlock };

const HEADER_SIZES = [
  { value: "h1", label: "Large" },
  { value: "h2", label: "Medium" },
  { value: "h3", label: "Small" },
];

export function BioBlockDialog({
  target,
  onClose,
}: {
  target: BlockTarget | null;
  onClose: () => void;
}) {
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
          onClose();
        }
      }}
    >
      <DialogContent>{shown && <BlockForm target={shown} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function BlockForm({ target, onClose }: { target: BlockTarget; onClose: () => void }) {
  const { type, block } = target;
  const label = blockType(type).label.toLowerCase();

  const [content, setContent] = useState<BlockContent>(block?.content ?? EMPTY_CONTENT[type]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageUrl, setImageUrl] = useState(block?.image_url ?? null);
  const imageInput = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { save } = useSaveBioBlock();
  const { uploading, upload } = useUploadBioBlockImage();

  const value = (key: string) => {
    return typeof content[key] === "string" ? content[key] : "";
  };

  const set = (key: string, next: string) => {
    setContent((current) => {
      return { ...current, [key]: next };
    });
    setErrors({});
  };

  /** The props of a text field for one part of the block. */
  const field = (key: string) => {
    return {
      value: value(key),
      error: errors[`content.${key}`],
      onValueChange: (next: string) => {
        return set(key, next);
      },
    };
  };

  /** The same for a web address, which people often type without its scheme. */
  const urlField = (key: string) => {
    return {
      ...field(key),
      inputMode: "url" as const,
      autoCapitalize: "none",
      spellCheck: false,
      placeholder: "https://example.com",
      onBlur: () => {
        return setContent((current) => {
          return { ...current, [key]: withScheme(value(key)) };
        });
      },
    };
  };

  const onSubmit = useFormSubmission(() => {
    // The button can be reached with Enter, before the field is left.
    const next = completeUrls(type, content);

    setContent(next);
    setIsSaving(true);
    save(
      { block, type, content: next },
      {
        onSuccess: onClose,
        onError: setErrors,
        onFinish: () => {
          return setIsSaving(false);
        },
      },
    );
  });

  const onPickImage = async (file: File) => {
    const image = await upload(file);

    if (image) {
      set("path", image.path);
      setImageUrl(image.url);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>
          {block ? "Edit" : "Add"} {label}
        </DialogTitle>
      </DialogHeader>

      {type === "link" && (
        <>
          <TextField label="Text" placeholder="My website" maxLength={255} {...field("label")} />
          <TextField label="Link" {...urlField("url")} />
        </>
      )}

      {type === "header" && (
        <>
          <TextField label="Text" placeholder="My projects" maxLength={255} {...field("text")} />
          <Field>
            <FieldLabel>Size</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="Size"
              className="w-fit!"
              value={value("size")}
              onValueChange={(size) => {
                if (size) {
                  set("size", size);
                }
              }}
            >
              {HEADER_SIZES.map((size) => {
                return (
                  <ToggleGroupItem key={size.value} value={size.value} className="px-3!">
                    {size.label}
                  </ToggleGroupItem>
                );
              })}
            </ToggleGroup>
          </Field>
        </>
      )}

      {type === "text" && (
        <Field data-invalid={errors["content.text"] ? true : undefined}>
          <FieldLabel htmlFor="bio-block-text">Text</FieldLabel>
          <Textarea
            id="bio-block-text"
            rows={4}
            placeholder="Write something"
            maxLength={5000}
            value={value("text")}
            onChange={(e) => {
              return set("text", e.target.value);
            }}
          />
          <FieldError>{errors["content.text"]}</FieldError>
        </Field>
      )}

      {type === "image" && (
        <>
          <Field data-invalid={errors["content.path"] ? true : undefined}>
            <input
              ref={imageInput}
              type="file"
              aria-label="Image"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  void onPickImage(file);
                }

                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={uploading}
              aria-label={imageUrl ? "Replace image" : "Upload an image"}
              onClick={() => {
                return imageInput.current?.click();
              }}
              className="flex min-h-36 w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg border-[1.5px] border-dashed border-foreground/20 text-muted-foreground transition-colors outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {imageUrl && !uploading ? (
                <img src={imageUrl} alt="" className="max-h-64 w-full object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-1.5 text-sm font-medium">
                  <ImageIcon className="size-5" />
                  {uploading ? "Uploading…" : "Upload an image"}
                </span>
              )}
            </button>
            <FieldDescription>JPG, PNG or WebP, up to 10 MB.</FieldDescription>
            <FieldError>{errors["content.path"]}</FieldError>
          </Field>
          <TextField
            label="Description"
            hint="Read aloud to people who can't see the image."
            placeholder="Two iced lattes on a bar"
            maxLength={255}
            {...field("alt")}
          />
          <TextField label="Link (optional)" {...urlField("link_url")} />
        </>
      )}

      {type === "embed" && (
        <TextField
          label="Link"
          hint="A video or a song from YouTube, Vimeo, Spotify or SoundCloud."
          {...urlField("url")}
          placeholder="https://www.youtube.com/watch?v=…"
        />
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving || uploading || !isComplete(type, content)}>
          {block ? "Save" : `Add ${label}`}
        </Button>
      </DialogFooter>
    </form>
  );
}

function TextField({
  label,
  hint,
  error,
  onValueChange,
  ...input
}: Omit<ComponentProps<typeof Input>, "id" | "onChange"> & {
  label: string;
  hint?: string;
  error?: string;
  onValueChange: (value: string) => void;
}) {
  const id = useId();

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        onChange={(e) => {
          return onValueChange(e.target.value);
        }}
        {...input}
      />
      {hint && <FieldDescription>{hint}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}
