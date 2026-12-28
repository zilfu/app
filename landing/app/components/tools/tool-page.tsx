import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { MoreLink } from "~/components/ui/card";
import { Heading, Section } from "~/components/ui/section";
import { tools, type ToolSlug } from "~/data/tools";
import { pageMeta } from "~/lib/page-meta";

export function toolMeta({
  slug,
  title,
  description,
}: {
  slug: ToolSlug;
  title: string;
  description: string;
}) {
  const path = `/tools/${slug}`;

  const { name } = tools.find((tool) => {
    return tool.slug === slug;
  })!;

  return pageMeta({
    title,
    description,
    path,
    crumbs: [
      { name: "Free tools", path: "/tools" },
      { name, path },
    ],
  });
}

export function ToolPage({
  title,
  rest,
  lead,
  children,
  pitch,
  related,
}: {
  title: string;
  rest: string;
  lead: string;
  children: React.ReactNode;
  /** Where Zilfu does the same job without the copy and paste. */
  pitch: { title: string; body: string; to: string; label: string };
  related: ToolSlug[];
}) {
  return (
    <>
      <main id="main-content">
        <section className="px-3 pt-14 sm:px-6 sm:pt-20">
          <div className="px-2">
            <Heading as="h1" center title={title} rest={rest} lead={lead} />
          </div>
          <div className="mx-auto mt-10 max-w-[74rem] sm:mt-14">{children}</div>
        </section>

        <Section className="pb-6 sm:pb-8">
          <div className="grid gap-x-14 gap-y-4 border-y border-line py-10 sm:py-14 lg:grid-cols-2">
            <h2 className="text-[2rem] heading sm:text-[2.6rem]">{pitch.title}</h2>
            <div>
              <p className="text-lg leading-relaxed text-pretty text-slate">{pitch.body}</p>
              <MoreLink to={pitch.to} className="mt-3">
                {pitch.label}
              </MoreLink>
            </div>
          </div>
        </Section>

        <Section label="More free tools">
          <Heading title="More free tools." />
          <ToolGrid slugs={related} className="mt-8 lg:grid-cols-3" />
        </Section>
      </main>
      <FinalCta />
    </>
  );
}

export function ToolGrid({
  slugs,
  as: Name = "h3",
  className = "",
}: {
  slugs: readonly ToolSlug[];
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${className}`}>
      {slugs.map((slug) => {
        const tool = tools.find((item) => {
          return item.slug === slug;
        })!;

        return (
          <li key={slug}>
            <Link
              to={`/tools/${slug}`}
              className="group flex h-full items-start justify-between gap-5 rounded-3xl bg-mist p-6 transition-colors hover:bg-frost sm:p-8"
            >
              <div>
                <Name className="text-[1.6rem] heading">{tool.name}</Name>
                <p className="mt-2.5 text-lg leading-snug text-pretty text-slate">{tool.summary}</p>
              </div>
              <ArrowRight
                className="mt-1.5 size-5 shrink-0 text-azure transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                aria-hidden
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
