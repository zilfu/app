import { Button } from "@zilfu/design/button";
import { Field, FieldError, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { isAddress } from "../domain/address";
import type { BioBlock, BioFontOption, BioThemeOption } from "../types";
import { useCreateBioPage } from "../use-cases/use-create-bio-page";
import { AddressInput } from "./address-input";
import { BioLayout, BioPanel, BioSectionHeader } from "./bio-layout";
import { BioPreview } from "./bio-preview";
import { BioThemePicker } from "./bio-theme-picker";

const SAMPLE_BLOCKS = ["Your website", "Your shop", "Your latest post"].map(
  (label, index): BioBlock => {
    return {
      id: index,
      type: "link",
      content: { label, url: "" },
      sort_order: index,
      is_visible: true,
      media: [],
    };
  },
);

interface Props {
  addressPrefix: string;
  themes: BioThemeOption[];
  fonts: BioFontOption[];
}

export function BioSetupForm({ addressPrefix, themes, fonts }: Props) {
  const { form, submit } = useCreateBioPage(themes[0].value);
  const { slug, title, theme: selected } = form.data;

  const theme =
    themes.find((option) => {
      return option.value === selected;
    }) ?? themes[0];

  const content = {
    title: title || "Your name or brand",
    description: "All your links in one place.",
    avatar: null,
    blocks: SAMPLE_BLOCKS,
    fonts,
  };

  const onSubmit = useFormSubmission(submit);

  return (
    <BioLayout preview={<BioPreview {...content} settings={theme.settings} />}>
      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <BioSectionHeader
          title="Make your link page"
          description="One address for all your links. Nobody sees it until you publish it."
        >
          <Button type="submit" disabled={form.processing || !isAddress(slug)}>
            Create page
          </Button>
        </BioSectionHeader>
        <BioPanel className="flex flex-col gap-5 p-4 sm:p-5">
          <Field data-invalid={form.errors.slug ? true : undefined}>
            <FieldLabel htmlFor="bio-address">Address</FieldLabel>
            <AddressInput
              id="bio-address"
              prefix={addressPrefix}
              value={slug}
              invalid={form.errors.slug !== undefined}
              onChange={(value) => {
                return form.setData("slug", value);
              }}
            />
            <FieldError>{form.errors.slug}</FieldError>
          </Field>
          <Field data-invalid={form.errors.title ? true : undefined}>
            <FieldLabel htmlFor="bio-title">Name</FieldLabel>
            <Input
              id="bio-title"
              placeholder="Your name or brand"
              maxLength={255}
              value={title}
              onChange={(e) => {
                return form.setData("title", e.target.value);
              }}
            />
            <FieldError>{form.errors.title}</FieldError>
          </Field>
        </BioPanel>
        <BioPanel className="p-4 sm:p-5">
          <BioThemePicker
            content={content}
            themes={themes}
            selected={selected}
            onSelect={(option) => {
              return form.setData("theme", option.value);
            }}
          />
        </BioPanel>
      </form>
    </BioLayout>
  );
}
