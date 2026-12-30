import { cn } from "@zilfu/design/utils";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Gradient } from "~/components/ui/gradient";
import type { getBlogArticles } from "~/lib/blog.server";

export type ArticleSummary = ReturnType<typeof getBlogArticles>[number];

function Facts({ article, className }: { article: ArticleSummary; className?: string }) {
  return (
    <p className={cn("text-[0.9375rem]", className)}>
      <time dateTime={article.publishedAt}>{article.publishedLabel}</time>
      <span aria-hidden> · </span>
      {article.readMinutes} min read
    </p>
  );
}

/** One article in a grid. */
export function ArticleCard({ article }: { article: ArticleSummary }) {
  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group flex h-full flex-col rounded-3xl bg-mist p-6 transition hover:bg-frost sm:p-7"
    >
      <h3 className="text-[1.375rem] heading leading-tight wrap-anywhere">{article.title}</h3>
      <p className="mt-3 line-clamp-3 leading-relaxed text-pretty text-slate">{article.excerpt}</p>
      <div className="mt-auto flex items-center justify-between gap-4 pt-6">
        <Facts article={article} className="text-slate" />
        <ArrowRight
          className="size-5 shrink-0 text-azure transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
          aria-hidden
        />
      </div>
    </Link>
  );
}

/** One article in a list. */
export function ArticleRow({ article }: { article: ArticleSummary }) {
  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group flex items-start gap-5 rounded-3xl px-4 py-5 transition-colors hover:bg-mist sm:px-6 sm:py-6"
    >
      <div className="min-w-0 grow">
        <h3 className="text-xl heading leading-tight wrap-anywhere sm:text-[1.5rem]">
          {article.title}
        </h3>
        <p className="mt-2 line-clamp-2 leading-relaxed text-pretty text-slate">
          {article.excerpt}
        </p>
        <Facts article={article} className="mt-2.5 text-slate" />
      </div>
      <ArrowRight
        className="mt-1 size-5 shrink-0 text-azure transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        aria-hidden
      />
    </Link>
  );
}

/** The newest article, on a gradient. */
export function LeadArticle({ article }: { article: ArticleSummary }) {
  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-3xl p-6 text-white sm:min-h-[30rem] sm:rounded-4xl sm:p-12"
    >
      <Gradient
        tone="sky"
        eager
        className="-z-10 transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-deep/90 via-deep/65 to-transparent" />
      <h2 className="max-w-3xl text-[2rem] heading wrap-anywhere sm:text-5xl">{article.title}</h2>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-pretty text-white/95">
        {article.excerpt}
      </p>
      <Facts article={article} className="mt-6 text-white/90" />
    </Link>
  );
}
