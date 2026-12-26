import { SettingsPage } from "@/features/settings";
import { WebhooksContent } from "@/features/webhooks";
import type { WebhooksContentProps } from "@/features/webhooks";
import { settingsLayout } from "@/layouts/settings-layout";

function Webhooks(props: WebhooksContentProps) {
  return (
    <SettingsPage
      section="webhooks"
      title="Webhooks"
      description="Send workspace events to your own applications and automations."
    >
      <WebhooksContent {...props} />
    </SettingsPage>
  );
}

Webhooks.layout = settingsLayout;

export default Webhooks;
