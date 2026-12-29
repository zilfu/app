import { cn } from "@zilfu/design/utils";
import { Link } from "react-router";
import { FinalCta } from "~/components/final-cta";
import { ToolGrid, toolMeta } from "~/components/tools/tool-page";
import { buttonClass } from "~/components/ui/button";
import { NetworkIcon } from "~/components/ui/network-icon";
import { Heading, Section } from "~/components/ui/section";
import { imageSizes, type ImageFormat } from "~/data/image-sizes";
import { networks } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";

export const handle: PageHandle = { tone: "azure" };

const description =
  "Every social media image size for 2026 in one cheat sheet: Instagram, Facebook, X, LinkedIn, TikTok, Pinterest, YouTube, and Threads, posts, stories, profiles, covers, and video specs.";

export function meta() {
  return toolMeta({
    slug: "social-media-image-sizes",
    title: "Social Media Image Sizes 2026: Cheat Sheet for Every Platform | Zilfu",
    description,
  });
}

const link = "font-medium text-azure underline-offset-4 hover:underline";

const shape = "bg-linear-to-b from-[#cfe4fb] to-air ring-1 ring-azure/35 ring-inset";

/** The shape of a format, drawn to scale. Only profile photos have their size as text, and the
 *  networks show those as a circle. */
function Shape({ format }: { format: ImageFormat }) {
  if (!format.width || !format.height) {
    return <span className={cn("size-16 rounded-full", shape)} aria-hidden />;
  }

  const scale = 64 / Math.max(format.width, format.height);

  return (
    <span className="grid size-16 shrink-0 place-items-center" aria-hidden>
      <span
        className={cn("rounded-md", shape)}
        style={{ width: format.width * scale, height: format.height * scale }}
      />
    </span>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content">
        <section className="px-4 pt-14 text-center sm:px-8 sm:pt-20">
          <Heading
            as="h1"
            center
            title="Social media image sizes, 2026."
            rest="Stop guessing."
            lead="Every post, Story, profile and cover size for eight networks, drawn to scale. Last checked in June 2026."
          />
          <nav
            aria-label="Networks"
            className="mx-auto mt-9 flex max-w-4xl flex-wrap justify-center gap-2"
          >
            {imageSizes.map((platform) => {
              return (
                <a key={platform.id} href={`#${platform.id}`} className={buttonClass("sky", "sm")}>
                  {platform.short ?? platform.name}
                </a>
              );
            })}
          </nav>
        </section>

        <Section className="grid gap-16 sm:gap-24">
          {imageSizes.map((platform) => {
            const known = networks.find((item) => {
              return item.key === platform.id;
            });

            return (
              <section
                key={platform.id}
                aria-labelledby={platform.id}
                className="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_1fr] lg:gap-12"
              >
                <div className="lg:sticky lg:top-28 lg:self-start">
                  {known && <NetworkIcon name={known.key} className="mb-4 size-9" />}
                  <h2
                    id={platform.id}
                    className="scroll-mt-28 text-[2rem] heading sm:text-[2.4rem]"
                  >
                    {platform.name} image sizes
                  </h2>
                </div>
                <div>
                  <ul className="border-t border-line">
                    {platform.formats.map((format) => {
                      return (
                        <li
                          key={format.format}
                          className="grid grid-cols-[4rem_1fr] items-center gap-x-5 gap-y-1 border-b border-line py-5 sm:grid-cols-[4rem_1fr_13rem] sm:gap-x-7"
                        >
                          <Shape format={format} />
                          <div className="max-sm:row-span-2">
                            <h3 className="text-lg font-semibold tight">{format.format}</h3>
                            <p className="text-pretty text-slate">{format.notes}</p>
                          </div>
                          <p className="text-xl font-semibold tight tabular-nums max-sm:col-start-2 sm:text-right">
                            {format.size ?? `${format.width} × ${format.height}`}
                            <span className="ml-2 text-base font-normal text-slate sm:ml-0 sm:block">
                              {format.ratio}
                            </span>
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                  {platform.id === "instagram" && (
                    <p className="mt-6 max-w-2xl leading-relaxed text-pretty text-slate">
                      Since early 2025 the profile grid shows posts at 3:4 instead of square. Keep
                      faces and words inside the middle 3:4 of a 4:5 picture and nothing gets cut on
                      your profile. Building a puzzle feed? The{" "}
                      <Link to="/tools/instagram-grid-maker" className={link}>
                        Instagram grid maker
                      </Link>{" "}
                      shows that crop.
                    </p>
                  )}
                </div>
              </section>
            );
          })}
          <p className="rounded-3xl bg-mist p-7 text-xl leading-relaxed text-pretty sm:p-10">
            Need a picture in one of these sizes now? The{" "}
            <Link to="/tools/image-resizer" className={link}>
              image resizer
            </Link>{" "}
            knows them all. Drop it in once and download every size. Zilfu also makes a picture
            smaller by itself when a network says it's too big.
          </p>
        </Section>

        <Section label="More free tools">
          <Heading title="More free tools." />
          <ToolGrid
            slugs={["image-resizer", "instagram-grid-maker", "character-counter"]}
            className="mt-8 lg:grid-cols-3"
          />
        </Section>
      </main>
      <FinalCta />
    </>
  );
}
