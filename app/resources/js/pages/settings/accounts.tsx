import { AccountsContent } from "@/features/accounts";
import type { AccountsContentProps } from "@/features/accounts";
import { SettingsPage } from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";

function Accounts(props: AccountsContentProps) {
  return (
    <SettingsPage
      section="accounts"
      title="Accounts"
      description="Connect social accounts and repair the connections that break."
    >
      <AccountsContent {...props} />
    </SettingsPage>
  );
}

Accounts.layout = settingsLayout;

export default Accounts;
