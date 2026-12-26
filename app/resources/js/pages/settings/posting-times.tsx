import { SettingsPage } from "@/features/settings";
import { SlotsContent } from "@/features/slots";
import type { SlotsContentProps } from "@/features/slots";
import { settingsLayout } from "@/layouts/settings-layout";

function PostingTimes(props: SlotsContentProps) {
  return (
    <SettingsPage
      section="posting-times"
      title="Posting times"
      description="The weekly times your queue publishes into."
    >
      <SlotsContent {...props} />
    </SettingsPage>
  );
}

PostingTimes.layout = settingsLayout;

export default PostingTimes;
