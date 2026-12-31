import { formatDate } from "@/shared/lib/dates";
import type { BackofficeSpace } from "../types";
import { DetailSection } from "./detail-section";

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

export function SpaceDetailsCard({ space }: { space: BackofficeSpace }) {
  return (
    <DetailSection title="Details" padded>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Detail label="Owner" value={space.owner?.name ?? "—"} />
        <Detail label="Owner email" value={space.owner?.email ?? "—"} />
        <Detail label="Created" value={formatDate(space.created_at)} />
      </dl>
    </DetailSection>
  );
}
