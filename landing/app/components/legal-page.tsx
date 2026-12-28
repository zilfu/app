import { MarkdownContent } from "~/components/markdown-content";
import type { getLegalPage } from "~/lib/legal.server";

export function LegalPage({ page }: { page: ReturnType<typeof getLegalPage> }) {
  return (
    <main id="main-content" className="mx-auto w-full max-w-[46rem] px-5 pt-16 pb-12 sm:pt-24">
      <article>
        <header className="mb-10 border-b border-line pb-9">
          <h1 className="text-[2.6rem] display sm:text-6xl">{page.title}</h1>
          <p className="mt-5 text-lg text-slate">
            Last updated <time dateTime={page.updatedAt}>{page.updatedLabel}</time>
          </p>
        </header>
        <MarkdownContent html={page.html} />
      </article>
    </main>
  );
}
