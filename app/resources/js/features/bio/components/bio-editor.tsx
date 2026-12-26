import { Button } from "@zilfu/design/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@zilfu/design/dialog";
import { ExternalLinkIcon, EyeIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import type { Account } from "@/shared/types";
import type { BioSectionId } from "../domain/sections";
import type { BioBlock, BioFontOption, BioPage, BioThemeOption } from "../types";
import { useBioDraft } from "../use-cases/use-bio-draft";
import type { SaveStatus } from "../use-cases/use-bio-draft";
import { useBioLook } from "../use-cases/use-bio-look";
import { usePublishBioPage } from "../use-cases/use-publish-bio-page";
import { useSocialIcons } from "../use-cases/use-social-icons";
import { BioAddressSection } from "./bio-address-section";
import { BioLayout } from "./bio-layout";
import { BioLinksSection } from "./bio-links-section";
import { BioColoursSection, BioFontSection, BioThemeSection } from "./bio-look-sections";
import { BioPreview } from "./bio-preview";
import { BioProfileSection } from "./bio-profile-section";

const SAVE_MESSAGES: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved",
  error: "Not saved",
};

interface Props {
  bioPage: BioPage;
  addressPrefix: string;
  accounts: Account[];
  blocks: BioBlock[];
  themes: BioThemeOption[];
  fonts: BioFontOption[];
}

export function BioEditor({ bioPage, addressPrefix, accounts, blocks, themes, fonts }: Props) {
  const [section, setSection] = useState<BioSectionId>("links");
  const editor = useBioDraft(bioPage);
  const look = useBioLook(editor, themes, fonts);
  const social = useSocialIcons(blocks);
  const publishing = usePublishBioPage();
  const { draft, setSettings } = editor;

  const content = {
    title: draft.title,
    description: draft.description,
    avatar: bioPage.avatar,
    blocks,
    fonts,
  };

  const preview = <BioPreview {...content} settings={draft.settings} />;

  const sections: Record<BioSectionId, React.ReactNode> = {
    links: <BioLinksSection blocks={blocks} />,
    profile: (
      <BioProfileSection bioPage={bioPage} editor={editor} social={social} accounts={accounts} />
    ),
    theme: <BioThemeSection look={look} content={content} themes={themes} selected={draft.theme} />,
    colours: <BioColoursSection settings={draft.settings} onChange={setSettings} />,
    font: <BioFontSection settings={draft.settings} onChange={setSettings} fonts={fonts} />,
    address: (
      <BioAddressSection bioPage={bioPage} addressPrefix={addressPrefix} publishing={publishing} />
    ),
  };

  return (
    <BioLayout
      section={section}
      onSelect={setSection}
      preview={preview}
      status={
        <PageStatus
          bioPage={bioPage}
          publishing={publishing}
          saveStatus={editor.status}
          preview={preview}
        />
      }
    >
      {sections[section]}
    </BioLayout>
  );
}

/** Whether people can see the page, and the way to it. */
function PageStatus({
  bioPage,
  publishing,
  saveStatus,
  preview,
}: {
  bioPage: BioPage;
  publishing: ReturnType<typeof usePublishBioPage>;
  saveStatus: SaveStatus;
  preview: React.ReactNode;
}) {
  const [isPreviewing, setIsPreviewing] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2 @min-[51rem]:flex-col @min-[51rem]:items-stretch">
      <p className="mr-auto flex items-center gap-2 text-sm">
        <span
          aria-hidden
          className={cn(
            "size-1.5 rounded-full",
            bioPage.is_enabled ? "bg-emerald-500" : "bg-muted-foreground/50",
          )}
        />
        {bioPage.is_enabled ? "Your page is live" : "Not published yet"}
        <span
          aria-live="polite"
          className={cn(
            "text-[0.8125rem]",
            saveStatus === "error" ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {SAVE_MESSAGES[saveStatus]}
        </span>
      </p>
      <Button
        type="button"
        variant="outline"
        className="@min-[62rem]:hidden"
        onClick={() => {
          return setIsPreviewing(true);
        }}
      >
        <EyeIcon />
        Preview
      </Button>
      {bioPage.is_enabled ? (
        <Button variant="outline" asChild>
          <a href={bioPage.public_url} target="_blank" rel="noopener">
            <ExternalLinkIcon />
            Open page
          </a>
        </Button>
      ) : (
        <Button
          type="button"
          disabled={publishing.isUpdating}
          onClick={() => {
            return publishing.publish(true);
          }}
        >
          Publish
        </Button>
      )}
      <Dialog open={isPreviewing} onOpenChange={setIsPreviewing}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Preview</DialogTitle>
          </DialogHeader>
          <div className="no-scrollbar h-[70svh] overflow-y-auto rounded-xl ring-1 ring-foreground/12">
            {preview}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
