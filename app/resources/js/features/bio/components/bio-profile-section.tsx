import { Button } from "@zilfu/design/button";
import { Field, FieldError, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { Textarea } from "@zilfu/design/textarea";
import { ImageIcon } from "lucide-react";
import { useRef } from "react";
import type { Account } from "@/shared/types";
import type { BioPage } from "../types";
import type { useBioDraft } from "../use-cases/use-bio-draft";
import type { useSocialIcons } from "../use-cases/use-social-icons";
import { useUploadBioAvatar } from "../use-cases/use-upload-bio-avatar";
import { BioPanel, BioSectionHeader } from "./bio-layout";
import { BioSocialIcons } from "./bio-social-icons";

interface Props {
  bioPage: BioPage;
  editor: ReturnType<typeof useBioDraft>;
  social: ReturnType<typeof useSocialIcons>;
  accounts: Account[];
}

/** The top of the page: its picture, texts and social icons. */
export function BioProfileSection({ bioPage, editor, social, accounts }: Props) {
  const { draft, errors, setText, save } = editor;

  return (
    <>
      <BioSectionHeader title="Profile" description="The top of your page." />

      <BioPanel className="flex flex-col gap-5 p-4 sm:p-5">
        <PictureField avatar={bioPage.avatar} />
        <Field data-invalid={errors.title ? true : undefined}>
          <FieldLabel htmlFor="bio-title">Name</FieldLabel>
          <Input
            id="bio-title"
            aria-invalid={errors.title ? true : undefined}
            placeholder="Your name or brand"
            maxLength={255}
            value={draft.title}
            onChange={(e) => {
              return setText("title", e.target.value);
            }}
            onBlur={save}
          />
          <FieldError>{errors.title}</FieldError>
        </Field>
        <Field data-invalid={errors.description ? true : undefined}>
          <FieldLabel htmlFor="bio-description">Description</FieldLabel>
          <Textarea
            id="bio-description"
            aria-invalid={errors.description ? true : undefined}
            rows={2}
            placeholder="A line about you"
            maxLength={1000}
            value={draft.description}
            onChange={(e) => {
              return setText("description", e.target.value);
            }}
            onBlur={save}
          />
          <FieldError>{errors.description}</FieldError>
        </Field>
      </BioPanel>

      <BioSocialIcons {...social} accounts={accounts} />
    </>
  );
}

function PictureField({ avatar }: { avatar: string | null }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const { uploading, upload } = useUploadBioAvatar();

  return (
    <div className="flex items-center gap-4">
      <input
        ref={fileInput}
        type="file"
        aria-label="Picture"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];

          if (file) {
            upload(file);
          }

          e.target.value = "";
        }}
      />
      {avatar ? (
        <img src={avatar} alt="" className="size-18 rounded-full object-cover" />
      ) : (
        <span className="flex size-18 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ImageIcon className="size-6" />
        </span>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={uploading}
        onClick={() => {
          return fileInput.current?.click();
        }}
      >
        {uploading ? "Uploading…" : avatar ? "Change picture" : "Add a picture"}
      </Button>
    </div>
  );
}
