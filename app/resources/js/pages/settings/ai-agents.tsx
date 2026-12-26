import { AiAgentsContent, SettingsPage } from "@/features/settings";
import type { AiAgentsContentProps } from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";

function AiAgents(props: AiAgentsContentProps) {
  return (
    <SettingsPage
      section="ai-agents"
      title="AI agents"
      description="Plan, schedule and check your posts from the assistant you already use."
    >
      <AiAgentsContent {...props} />
    </SettingsPage>
  );
}

AiAgents.layout = settingsLayout;

export default AiAgents;
