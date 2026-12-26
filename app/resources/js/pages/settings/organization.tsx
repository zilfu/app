import { router, useForm } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Input } from "@zilfu/design/input";
import { Switch } from "@zilfu/design/switch";
import { UploadIcon } from "lucide-react";
import { useRef } from "react";
import {
  ReportBrandPreview,
  SettingsPage,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  TimezonePicker,
} from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { cn } from "@/shared/lib/utils";

interface Branding {
  name: string;
  logo_url: string | null;
  accent: string | null;
  footer: string | null;
  hide_zilfu: boolean;
}

interface Props {
  branding: Branding;
  timezone: string;
  weekly_digest_enabled: boolean;
}

const DEFAULT_ACCENT = "#4f46e5";

const PRESET_ACCENTS = [
  "#4f46e5",
  "#0f766e",
  "#b91c1c",
  "#c2410c",
  "#7c3aed",
  "#0369a1",
  "#15803d",
  "#18181b",
];

const onPickLogo = (file: File | undefined) => {
  if (!file) {
    return;
  }

  router.post(
    "/settings/organization/logo",
    { file },
    { forceFormData: true, preserveScroll: true },
  );
};

function OrganizationSettings({ branding, timezone, weekly_digest_enabled }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);

  /* One form for the whole page. The name is a column and the rest is a jsonb
     blob, but that is storage, not something the reader should have to know
     when deciding which Save button applies to what. */
  const form = useForm({
    name: branding.name,
    timezone,
    accent: branding.accent ?? DEFAULT_ACCENT,
    footer: branding.footer ?? "",
    hide_zilfu: branding.hide_zilfu,
    weekly_digest_enabled,
  });

  const onSubmit = useFormSubmission(() => {
    form.put("/settings/organization", { preserveScroll: true });
  });

  return (
    <SettingsPage
      section="organization"
      title="Organization"
      description="Your agency or company, and the brand on every client report."
    >
      {/**
       * One form wraps every panel. The logo inside it uploads on its own — a
       * file cannot wait for a Save that might never come — so its controls are
       * type="button" and post separately.
       */}
      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <SettingsPanel title="Details" description="Every workspace you own belongs to it.">
          <SettingsRows>
            <SettingsRow
              label="Name"
              htmlFor="organization-name"
              description="Used on reports when nothing else is set."
              error={form.errors.name}
            >
              <Input
                id="organization-name"
                type="text"
                placeholder="e.g. Acme Social"
                className="@md/field-group:w-65"
                value={form.data.name}
                onChange={(e) => {
                  return form.setData("name", e.target.value);
                }}
              />
            </SettingsRow>
            <SettingsRow
              label="Timezone"
              description="For scheduling, calendars and analytics in every workspace. Posts already scheduled keep their time."
              error={form.errors.timezone}
            >
              <div className="@md/field-group:w-65">
                <TimezonePicker
                  value={form.data.timezone}
                  onChange={(value) => {
                    return form.setData("timezone", value);
                  }}
                />
              </div>
            </SettingsRow>
            <SettingsRow
              inline
              label="Weekly digest"
              description="An email every Saturday with what you published and how each account did. Skipped in weeks with nothing to say."
            >
              <Switch
                checked={form.data.weekly_digest_enabled}
                onCheckedChange={(checked) => {
                  return form.setData("weekly_digest_enabled", checked);
                }}
                aria-label="Send the weekly digest"
              />
            </SettingsRow>
          </SettingsRows>
        </SettingsPanel>

        <SettingsPanel
          title="Report branding"
          description="Your logo, colour and footer on every report a client opens."
        >
          <SettingsRows>
            <SettingsRow
              label="Logo"
              description="PNG, JPG or WebP, up to 5 MB. It is cropped to a square."
            >
              <div className="flex items-center gap-2">
                {branding.logo_url && (
                  <>
                    <img
                      src={branding.logo_url}
                      alt="Your logo"
                      className="mr-1 size-9 rounded-md border object-cover"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        return router.delete("/settings/organization/logo", {
                          preserveScroll: true,
                        });
                      }}
                    >
                      Remove
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    return fileInput.current?.click();
                  }}
                >
                  <UploadIcon data-icon="inline-start" />
                  {branding.logo_url ? "Replace" : "Upload"}
                </Button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    onPickLogo(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </SettingsRow>
            <SettingsRow
              label="Accent colour"
              htmlFor="brand-accent"
              description="Used for headings and charts."
              error={form.errors.accent}
            >
              <div className="flex flex-col gap-2 @md/field-group:items-end">
                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_ACCENTS.map((preset) => {
                    const selected = form.data.accent.toLowerCase() === preset;

                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-label={`Use ${preset}`}
                        aria-pressed={selected}
                        onClick={() => {
                          return form.setData("accent", preset);
                        }}
                        className={cn(
                          "size-6 rounded-full ring-offset-2 ring-offset-card transition outline-none hover:ring-2 hover:ring-border focus-visible:ring-2 focus-visible:ring-ring",
                          selected && "ring-2 ring-foreground hover:ring-foreground",
                        )}
                        style={{ backgroundColor: preset }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    id="brand-accent"
                    type="color"
                    aria-label="Custom accent colour"
                    className="w-10 p-1"
                    value={form.data.accent}
                    onChange={(e) => {
                      return form.setData("accent", e.target.value);
                    }}
                  />
                  <Input
                    aria-label="Accent hex value"
                    type="text"
                    className="w-28 font-mono"
                    value={form.data.accent}
                    onChange={(e) => {
                      return form.setData("accent", e.target.value);
                    }}
                  />
                </div>
              </div>
            </SettingsRow>
            <SettingsRow
              label="Report footer"
              htmlFor="brand-footer"
              description="A line at the bottom of each report."
              error={form.errors.footer}
            >
              <Input
                id="brand-footer"
                type="text"
                placeholder="e.g. Questions? hello@acme.social"
                className="@md/field-group:w-65"
                value={form.data.footer}
                onChange={(e) => {
                  return form.setData("footer", e.target.value);
                }}
              />
            </SettingsRow>
            <SettingsRow
              inline
              label="Hide Zilfu branding"
              description="Removes the “Powered by” line from shared reports."
            >
              <Switch
                checked={form.data.hide_zilfu}
                onCheckedChange={(checked) => {
                  return form.setData("hide_zilfu", checked);
                }}
                aria-label="Hide Zilfu branding"
              />
            </SettingsRow>
          </SettingsRows>

          {/* Next to the controls that shape it: this brand goes to a client, on
              the one page of the product its owner never otherwise opens. */}
          <div className="flex flex-col gap-3 rounded-lg bg-muted p-4 sm:p-6">
            <div className="mx-auto w-full max-w-md">
              <ReportBrandPreview
                name={form.data.name}
                logoUrl={branding.logo_url}
                accent={form.data.accent}
                footer={form.data.footer}
                hideZilfu={form.data.hide_zilfu}
              />
            </div>
            <p className="text-center text-xs text-muted-foreground">
              A preview with example numbers.
            </p>
          </div>
        </SettingsPanel>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={form.processing}>
            Save changes
          </Button>
          {form.isDirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
        </div>
      </form>
    </SettingsPage>
  );
}

OrganizationSettings.layout = settingsLayout;

export default OrganizationSettings;
