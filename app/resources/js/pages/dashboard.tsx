import { router } from "@inertiajs/react";
import { format } from "date-fns";
import { useState } from "react";
import { PAGE_SHELL_FLUSH_SCROLLER, PageShell } from "@/components/page-shell";
import { AccountPicker } from "@/features/analytics";
import { GetMore, GoingOutNext, greeting, ResultsSection } from "@/features/dashboard";
import type { Results } from "@/features/dashboard";
import { PostComposer, useDeletePost } from "@/features/posts";
import { AppLayout } from "@/layouts/app-layout";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { useSession } from "@/shared/hooks/use-session";
import { cn } from "@/shared/lib/utils";
import type { Account, Post, Space } from "@/shared/types";

interface Props {
  space: Space;
  accounts: { data: Account[] };
  account_id: number | null;
  results?: Results | null;
  upcoming: { data: Post[] };
  free_slots: string[];
  bio_url: string | null;
  rating: number | null;
  review_url: string | null;
}

/** The row is the only part of the page a post can change. */
function reloadSchedule() {
  router.reload({ only: ["upcoming", "free_slots"] });
}

function switchAccount(accountId: number) {
  router.get(
    "/dashboard",
    { account_id: accountId },
    { preserveState: true, preserveScroll: true, only: ["account_id", "results"] },
  );
}

function Dashboard({
  space,
  accounts,
  account_id,
  results,
  upcoming,
  free_slots,
  bio_url,
  rating,
  review_url,
}: Props) {
  const { user } = useSession();
  const { canCreate, canEdit, canPublish, canDelete } = usePermissions();
  const { deletePost } = useDeletePost(space.id);
  const [openPost, setOpenPost] = useState<Post | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [writeAt, setWriteAt] = useState<Date | null>(null);
  const isNew = accounts.data.length === 0;

  const write = (at: Date | null) => {
    setWriteAt(at);
    setIsWriting(true);
  };

  return (
    <PageShell variant="card">
      <header className="flex shrink-0 flex-col gap-1 px-6 pt-5 pb-4">
        {/* Below md the layout's bar already names the page. */}
        <h1 className="hidden text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase md:block">
          Dashboard
        </h1>
        <p className="truncate text-2xl font-semibold tracking-tight">
          {greeting(user?.name ?? "", new Date(), isNew)}
        </p>
      </header>
      <div className={cn(PAGE_SHELL_FLUSH_SCROLLER, "flex flex-col px-6")}>
        <div className="flex w-full min-w-0 flex-col gap-8 pt-1 pb-8">
          <GetMore isNew={isNew} bioUrl={bio_url} rating={rating} reviewUrl={review_url} />
          <ResultsSection
            accounts={accounts.data}
            accountId={account_id}
            results={results}
            picker={
              !isNew && (
                <AccountPicker
                  accounts={accounts.data}
                  accountId={account_id}
                  onChange={switchAccount}
                />
              )
            }
            onWrite={
              canCreate
                ? () => {
                    return write(null);
                  }
                : undefined
            }
          />
          <GoingOutNext
            posts={upcoming.data}
            freeSlots={free_slots}
            onOpen={setOpenPost}
            onWrite={write}
          />
        </div>
      </div>
      <PostComposer
        intent="create"
        open={isWriting}
        onOpenChange={setIsWriting}
        space={space}
        accounts={accounts.data}
        initialSlot={
          writeAt && {
            slot: { id: 0, day_of_week: 0, time: format(writeAt, "HH:mm:ss") },
            date: writeAt,
          }
        }
        canPublish={canPublish}
      />
      <PostComposer
        intent="edit"
        open={openPost !== null}
        onOpenChange={(open) => {
          if (!open) {
            setOpenPost(null);
          }
        }}
        space={space}
        post={openPost}
        canPublish={canPublish}
        canDelete={canDelete}
        onDelete={(post) => {
          void deletePost(post, {
            onSuccess: () => {
              return setOpenPost(null);
            },
          });
        }}
        readOnly={!canEdit}
        onSuccess={reloadSchedule}
      />
    </PageShell>
  );
}

Dashboard.layout = (page: React.ReactNode) => {
  return <AppLayout title="Dashboard">{page}</AppLayout>;
};

export default Dashboard;
