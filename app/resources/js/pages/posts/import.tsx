import { Link, usePage } from "@inertiajs/react";
import { PageShell, PageShellBody } from "@/components/page-shell";
import { CsvDropzone, CsvImportForm, CsvImportStatus, useCsvFile } from "@/features/posts";
import type { CsvImportSummary } from "@/features/posts";
import { AppLayout } from "@/layouts/app-layout";
import { usePermissions } from "@/shared/hooks/use-permissions";
import { formatDateTime } from "@/shared/lib/dates";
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

  return (
    <PageShell title="Import posts" description="Bring your scheduled posts from another tool.">
      <PageShellBody className="max-w-3xl">
        {file ? (
          <CsvImportForm
            space={space}
            accounts={accounts.data}
            file={file}
            maxRows={max_rows}
            canPublish={canPublish}
            onCancel={close}
          />
        ) : (
          <>
            {flash.success && (
              <p
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-200"
              >
                {flash.success}
              </p>
            )}
            <CsvDropzone
              error={error}
              onFile={(chosen) => {
                void open(chosen);
              }}
            />
            {recent.length > 0 && (
              <section className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold">Recent imports</h2>
                <ul className="divide-y rounded-xl bg-card text-sm shadow-xs ring-1 ring-foreground/10">
                  {recent.map((summary) => {
                    return (
                      <li key={summary.id}>
                        <Link
                          href={`/posts/import/${summary.id}`}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
                        >
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {summary.file_name ?? "CSV file"}
                          </span>
                          <span className="hidden text-muted-foreground sm:inline">
                            {formatDateTime(summary.created_at)}
                          </span>
                          <CsvImportStatus summary={summary} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </PageShellBody>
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
