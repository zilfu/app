import { usePage } from "@inertiajs/react";
import { useEffect } from "react";
import { toast } from "sonner";
import { PageShell } from "@/components/page-shell";
import { CsvImportReview, CsvImportUpload, useCsvFile } from "@/features/posts";
import type { CsvImportSummary } from "@/features/posts";
import { AppLayout } from "@/layouts/app-layout";
import { usePermissions } from "@/shared/hooks/use-permissions";
import type { Account, Space } from "@/shared/types";

interface Props {
  space: Space;
  accounts: { data: Account[] };
  max_rows: number;
  recent: CsvImportSummary[];
}

function ImportPosts({ space, accounts, max_rows, recent }: Props) {
  const { flash } = usePage().props;
  const { canPublish } = usePermissions();
  const { file, error, open, close } = useCsvFile();

  // Set after an import was undone.
  useEffect(() => {
    if (flash.success) {
      toast.success(flash.success);
    }
  }, [flash.success]);

  return (
    <PageShell variant="card">
      {file ? (
        <CsvImportReview
          space={space}
          accounts={accounts.data}
          file={file}
          maxRows={max_rows}
          canPublish={canPublish}
          onCancel={close}
        />
      ) : (
        <CsvImportUpload
          error={error}
          recent={recent}
          onFile={(chosen) => {
            void open(chosen);
          }}
        />
      )}
    </PageShell>
  );
}

ImportPosts.layout = (page: React.ReactNode) => {
  return (
    <AppLayout title="Import posts" back={{ href: "/posts", label: "Posts" }}>
      {page}
    </AppLayout>
  );
};

export default ImportPosts;
