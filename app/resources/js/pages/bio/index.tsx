import { Head } from "@inertiajs/react";
import { BioEditor, BioSetupForm } from "@/features/bio";
import type { BioBlock, BioFontOption, BioPage, BioThemeOption } from "@/features/bio";
import { AppLayout } from "@/layouts/app-layout";
import type { Account } from "@/shared/types";

interface Props {
  bioPage: BioPage | null;
  addressPrefix: string;
  accounts: { data: Account[] };
  blocks: { data: BioBlock[] };
  themes: BioThemeOption[];
  fonts: BioFontOption[];
}

function Bio({ bioPage, addressPrefix, accounts, blocks, themes, fonts }: Props) {
  const families = fonts
    .map((font) => {
      return font.bunny;
    })
    .join("|");

  return (
    <>
      <Head>
        <link
          rel="stylesheet"
          href={`https://fonts.bunny.net/css?family=${families}&display=swap`}
        />
      </Head>
      {bioPage ? (
        <BioEditor
          key={bioPage.id}
          bioPage={bioPage}
          addressPrefix={addressPrefix}
          accounts={accounts.data}
          blocks={blocks.data}
          themes={themes}
          fonts={fonts}
        />
      ) : (
        <BioSetupForm addressPrefix={addressPrefix} themes={themes} fonts={fonts} />
      )}
    </>
  );
}

Bio.layout = (page: React.ReactNode) => {
  return <AppLayout title="Link in Bio">{page}</AppLayout>;
};

export default Bio;
