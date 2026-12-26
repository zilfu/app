import { ApiContent, SettingsPage } from "@/features/settings";
import type { ApiContentProps } from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";

function Api(props: ApiContentProps) {
  return (
    <SettingsPage
      section="api"
      title="REST API"
      description="Build on Zilfu with your key, the SDK and the reference."
    >
      <ApiContent {...props} />
    </SettingsPage>
  );
}

Api.layout = settingsLayout;

export default Api;
