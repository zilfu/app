import { useState } from "react";
import { Board, Choice, CopyButton, Label, TextInput, Tip } from "~/components/tools/kit";
import { ToolPage, toolMeta } from "~/components/tools/tool-page";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { hour: "noon" };

const description =
  "Build UTM tracking links for Google Analytics with one-click presets for Instagram, Facebook, X, LinkedIn, and email. Live preview, copy-ready, no signup, free UTM generator.";

export function meta() {
  return toolMeta({
    slug: "utm-builder",
    title: "Free UTM Builder: Create Campaign Tracking URLs in Seconds | Zilfu",
    description,
  });
}

const presets = [
  { label: "Instagram bio", source: "instagram", medium: "social", content: "bio-link" },
  { label: "Instagram story", source: "instagram", medium: "social", content: "story" },
  { label: "Facebook post", source: "facebook", medium: "social", content: "" },
  { label: "X post", source: "x", medium: "social", content: "" },
  { label: "LinkedIn post", source: "linkedin", medium: "social", content: "" },
  { label: "Newsletter", source: "newsletter", medium: "email", content: "" },
];

const fields = [
  {
    key: "utm_source",
    label: "Campaign source",
    hint: "where the visit comes from",
    placeholder: "instagram",
    required: true,
  },
  { key: "utm_medium", label: "Campaign medium", hint: "the channel type", placeholder: "social" },
  {
    key: "utm_campaign",
    label: "Campaign name",
    hint: "the promotion or push",
    placeholder: "spring-launch",
  },
  {
    key: "utm_content",
    label: "Campaign content",
    hint: "variant or placement",
    placeholder: "bio-link",
  },
  {
    key: "utm_term",
    label: "Campaign term",
    hint: "paid keywords, rarely needed",
    placeholder: "",
  },
] as const;

type Param = (typeof fields)[number]["key"];

function build(raw: string, params: Record<Param, string>) {
  if (!raw.trim() || !params.utm_source.trim()) {
    return { output: "", invalid: false };
  }

  let target: URL;

  try {
    target = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return { output: "", invalid: true };
  }

  for (const [param, value] of Object.entries(params)) {
    // Otherwise "Instagram" and "instagram" would be counted apart.
    const clean = value.trim().toLowerCase().replace(/\s+/g, "-");

    if (clean) {
      target.searchParams.set(param, clean);
    } else {
      target.searchParams.delete(param);
    }
  }

  return { output: target.toString(), invalid: false };
}

function Builder() {
  const [address, setAddress] = useState("");
  const [preset, setPreset] = useState<string | null>(null);

  const [params, setParams] = useState<Record<Param, string>>({
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_content: "",
    utm_term: "",
  });

  const { output, invalid } = build(address, params);

  return (
    <Board
      input={
        <div className="grid gap-6">
          <Choice
            label="Start from"
            options={presets.map((item) => {
              return { value: item.label, label: item.label };
            })}
            value={preset}
            onChange={(value) => {
              const item = presets.find((candidate) => {
                return candidate.label === value;
              })!;

              setPreset(value);
              setParams({
                ...params,
                utm_source: item.source,
                utm_medium: item.medium,
                utm_content: item.content,
              });
            }}
          />
          <div>
            <Label htmlFor="address" hint="required">
              Page to send people to
            </Label>
            <TextInput
              id="address"
              type="url"
              required
              placeholder="https://example.com/winter"
              autoComplete="off"
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
              }}
            />
          </div>
          {fields.map((field) => {
            const required = "required" in field;

            return (
              <div key={field.key}>
                <Label htmlFor={field.key} hint={`${field.hint}${required ? ", required" : ""}`}>
                  {field.label}
                </Label>
                <TextInput
                  id={field.key}
                  required={required}
                  placeholder={field.placeholder}
                  autoComplete="off"
                  value={params[field.key]}
                  onChange={(event) => {
                    setParams({ ...params, [field.key]: event.target.value });
                  }}
                />
              </div>
            );
          })}
        </div>
      }
    >
      <p className="text-2xl heading">Your link</p>
      <output
        className="mt-4 block min-h-40 rounded-2xl bg-white p-5 text-lg leading-relaxed break-all sm:rounded-3xl sm:p-6"
        aria-live="polite"
      >
        {output || (
          <span className="text-slate">
            {invalid
              ? "That address doesn't look right yet."
              : "Fill in the page and the source, and it appears here."}
          </span>
        )}
      </output>
      <CopyButton text={output} look="ink" className="mt-5">
        Copy the link
      </CopyButton>
      <Tip>
        We write every value in lowercase with dashes. Otherwise your analytics count
        &ldquo;Instagram&rdquo; and &ldquo;instagram&rdquo; as two places.
      </Tip>
    </Board>
  );
}

export default function Page() {
  return (
    <ToolPage
      title="Know which post brought them."
      rest="Tag the link first."
      lead="Free UTM builder. Pick where the link goes, add your page and copy an address that Google Analytics can read."
      pitch={{
        title: "Put the tagged link where people tap.",
        body: "Schedule it as a first comment on Instagram, Facebook, LinkedIn or Threads, or add it to your bio page. Both come with Zilfu.",
        to: "/features/first-comment",
        label: "See first comment",
      }}
      related={["engagement-rate-calculator", "character-counter", "social-media-image-sizes"]}
    >
      <Builder />
    </ToolPage>
  );
}
