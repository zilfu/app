import { Badge } from "@zilfu/design/badge";
import { AccountAvatar } from "@/components/account-avatar";
import type { Account } from "@/shared/types";
import { DetailSection } from "./detail-section";

function AccountRow({ account }: { account: Account }) {
  return (
    <div className="flex items-center gap-3 px-5 py-2.5">
      <AccountAvatar social={account.social} src={account.avatar} name={account.display_name} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">{account.display_name}</span>
        <span className="truncate text-xs text-muted-foreground">@{account.handler}</span>
      </div>
      <Badge
        variant="outline"
        className="ml-auto text-xs font-normal text-muted-foreground capitalize"
      >
        {account.social}
      </Badge>
      {(!account.is_active || account.disconnected_at) && (
        <Badge variant="destructive" className="text-xs font-normal">
          Disconnected
        </Badge>
      )}
    </div>
  );
}

export function SpaceAccounts({ accounts }: { accounts: Account[] }) {
  return (
    <DetailSection title="Accounts" empty={accounts.length === 0 && "This space has no accounts."}>
      <div className="flex flex-col divide-y">
        {accounts.map((account) => {
          return <AccountRow key={account.id} account={account} />;
        })}
      </div>
    </DetailSection>
  );
}
