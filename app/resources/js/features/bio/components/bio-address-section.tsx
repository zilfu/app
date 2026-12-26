import { Button } from "@zilfu/design/button";
import { Switch } from "@zilfu/design/switch";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { useClipboard } from "@/shared/hooks/use-clipboard";
import { displayUrl } from "../domain/urls";
import type { BioPage } from "../types";
import type { usePublishBioPage } from "../use-cases/use-publish-bio-page";
import { BioAddressDialog } from "./bio-address-dialog";
import { BioPanel, BioSectionHeader } from "./bio-layout";

interface Props {
  bioPage: BioPage;
  addressPrefix: string;
  publishing: ReturnType<typeof usePublishBioPage>;
}

export function BioAddressSection({ bioPage, addressPrefix, publishing }: Props) {
  const { copied, copy } = useClipboard();
  const [isChanging, setIsChanging] = useState(false);

  return (
    <>
      <BioSectionHeader title="Address" description="The one link to put in your profiles." />
      <BioPanel className="divide-y">
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <p className="text-xl font-medium tracking-tight break-all">
            {displayUrl(bioPage.public_url)}
          </p>
          <div className="flex gap-2">
            {/* The page can't be found until it is published. */}
            {bioPage.is_enabled && (
              <Button
                type="button"
                onClick={() => {
                  return copy(bioPage.public_url);
                }}
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
                {copied ? "Copied" : "Copy address"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                return setIsChanging(true);
              }}
            >
              Change address
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 p-4 sm:px-5">
          <div>
            <p id="bio-published" className="text-sm font-medium">
              Published
            </p>
            <p className="text-[0.8125rem] text-muted-foreground">
              Switch it off to take the page offline for a while.
            </p>
          </div>
          <Switch
            size="sm"
            aria-labelledby="bio-published"
            checked={bioPage.is_enabled}
            disabled={publishing.isUpdating}
            onCheckedChange={publishing.publish}
          />
        </div>
      </BioPanel>
      <BioAddressDialog
        bioPage={bioPage}
        addressPrefix={addressPrefix}
        open={isChanging}
        onOpenChange={setIsChanging}
      />
    </>
  );
}
